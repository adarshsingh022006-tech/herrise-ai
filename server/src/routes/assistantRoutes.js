import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { AIConversation } from '../models/AIConversation.js';
import { BusinessProfile } from '../models/BusinessProfile.js';
import { Transaction } from '../models/Transaction.js';
import { LoanScenario } from '../models/LoanScenario.js';
import { BusinessTwinScenario } from '../models/BusinessTwinScenario.js';
import { User } from '../models/User.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth, setAuthCookie, signAuthToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { summarizeTransactions } from '../utils/financialMath.js';
import { generateCoachResponse } from '../services/aiCoachService.js';

const router = express.Router();

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a question').max(1000),
  language: z.enum(['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn']).optional().default('en'),
  includeFinancialContext: z.boolean().optional().default(true),
});

const consentSchema = z.object({
  aiExternalConsent: z.boolean(),
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let conversation;
    if (isDbConnected()) {
      conversation = await AIConversation.findOne({ userId }).lean();
    } else {
      await demoStore.ensureSeeded();
      conversation = demoStore.aiConversations.find((c) => String(c.userId) === userId) || null;
    }
    return res.json({
      messages: conversation?.messages || [],
      externalAiConfigured: Boolean(env.geminiApiKey),
      aiExternalConsent: req.user.aiExternalConsent,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/consent', requireAuth, validateBody(consentSchema), async (req, res, next) => {
  try {
    const { aiExternalConsent } = req.validated;
    if (isDbConnected()) {
      await User.findByIdAndUpdate(req.user.id, { $set: { aiExternalConsent } });
    } else {
      await demoStore.ensureSeeded();
      const user = demoStore.findUserById(req.user.id);
      if (user) {
        user.aiExternalConsent = aiExternalConsent;
        const profile = demoStore.profiles.find((p) => String(p.userId) === req.user.id) || null;
        setAuthCookie(res, signAuthToken(user, profile), req);
      }
    }
    return res.json({ aiExternalConsent });
  } catch (err) {
    return next(err);
  }
});

router.post('/chat', requireAuth, validateBody(chatSchema), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { message, language, includeFinancialContext } = req.validated;

    let profile = null;
    let transactions = [];
    let loanScenarios = [];
    let twinScenarios = [];
    if (includeFinancialContext) {
      if (isDbConnected()) {
        [profile, transactions, loanScenarios, twinScenarios] = await Promise.all([
          BusinessProfile.findOne({ userId }).lean(),
          Transaction.find({ userId }).lean(),
          LoanScenario.find({ userId }).sort({ createdAt: -1 }).limit(3).lean(),
          BusinessTwinScenario.find({ userId }).sort({ createdAt: -1 }).limit(3).lean(),
        ]);
      } else {
        await demoStore.ensureSeeded();
        profile = demoStore.profiles.find((p) => String(p.userId) === userId) || null;
        transactions = demoStore.transactions.filter((t) => String(t.userId) === userId);
        loanScenarios = (demoStore.loanScenarios || []).filter((l) => String(l.userId) === userId);
        twinScenarios = (demoStore.businessTwinScenarios || []).filter((t) => String(t.userId) === userId);
      }
    }

    const summary = includeFinancialContext ? summarizeTransactions(transactions) : null;

    const reply = await generateCoachResponse({
      message,
      language,
      aiExternalConsent: req.user.aiExternalConsent,
      summary,
      profile,
      loanScenarios,
      twinScenarios,
    });

    const userMsg = {
      role: 'user',
      content: message,
      mode: reply.mode,
      suggestedLinks: [],
      createdAt: new Date(),
    };
    const assistantMsg = {
      role: 'assistant',
      content: reply.content,
      mode: reply.mode,
      suggestedLinks: reply.suggestedLinks,
      createdAt: new Date(),
    };

    if (isDbConnected()) {
      await AIConversation.findOneAndUpdate(
        { userId },
        {
          $set: { language },
          $push: { messages: { $each: [userMsg, assistantMsg], $slice: -40 } },
        },
        { upsert: true, new: true }
      );
    } else {
      let convo = demoStore.aiConversations.find((c) => String(c.userId) === userId);
      if (!convo) {
        convo = { _id: demoStore.genId(), userId, language, messages: [] };
        demoStore.aiConversations.push(convo);
      }
      convo.language = language;
      convo.messages.push(userMsg, assistantMsg);
      if (convo.messages.length > 40) convo.messages = convo.messages.slice(-40);
    }

    return res.json({
      reply: assistantMsg,
      externalAiConfigured: Boolean(env.geminiApiKey),
      aiExternalConsent: req.user.aiExternalConsent,
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/history', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    if (isDbConnected()) {
      await AIConversation.deleteMany({ userId });
    } else {
      demoStore.aiConversations = demoStore.aiConversations.filter(
        (c) => String(c.userId) !== userId
      );
    }
    return res.json({ message: 'Chat history cleared.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
