import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { FraudCheckReport } from '../models/FraudCheckReport.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import {
  analyzeSuspiciousMessage,
  TRAINING_SCAM_EXAMPLES,
} from '../services/fraudShieldService.js';

const router = express.Router();

const analyzeSchema = z.object({
  message: z.string().trim().min(5, 'Paste a message or offer text to screen').max(4000),
  offerDetails: z.string().trim().max(1500).optional().default(''),
  language: z.enum(['en', 'hi', 'mr']).optional().default('en'),
  saveOptIn: z.boolean().optional().default(false),
  saveTitle: z.string().trim().max(120).optional().default('Screened Message Note'),
});

router.get('/samples', requireAuth, (_req, res) => {
  return res.json({ samples: TRAINING_SCAM_EXAMPLES });
});

router.post('/analyze', requireAuth, validateBody(analyzeSchema), async (req, res, next) => {
  try {
    const { message, offerDetails, language, saveOptIn, saveTitle } = req.validated;

    const analysis = await analyzeSuspiciousMessage({
      message,
      offerDetails,
      language,
      aiExternalConsent: req.user.aiExternalConsent,
    });

    // Only persist anonymized summary if user explicitly opts in
    let savedReport = null;
    if (saveOptIn) {
      const payload = {
        userId: req.user.id,
        title: saveTitle || 'Screened Message Note',
        riskCategory: analysis.riskCategory,
        triggeredRules: analysis.triggeredWarnings.map((w) => w.title),
        redactedPreview: `${message.slice(0, 120)}${message.length > 120 ? '...' : ''}`,
      };
      if (isDbConnected()) {
        savedReport = await FraudCheckReport.create(payload);
      } else {
        await demoStore.ensureSeeded();
        if (!demoStore.fraudReports) demoStore.fraudReports = [];
        savedReport = {
          _id: demoStore.genId(),
          ...payload,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        demoStore.fraudReports.unshift(savedReport);
      }
    }

    return res.json({
      analysis,
      persisted: Boolean(savedReport),
      savedReport,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/saved', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const reports = isDbConnected()
      ? await FraudCheckReport.find({ userId }).sort({ createdAt: -1 }).lean()
      : (await demoStore.ensureSeeded(),
        (demoStore.fraudReports || []).filter((r) => String(r.userId) === userId));

    return res.json({ reports });
  } catch (err) {
    return next(err);
  }
});

router.delete('/saved/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await FraudCheckReport.findOneAndDelete({ _id: id, userId });
      if (!deleted) return res.status(404).json({ error: 'Saved report not found.' });
    } else {
      const list = demoStore.fraudReports || [];
      const idx = list.findIndex((r) => String(r._id) === id && String(r.userId) === userId);
      if (idx === -1) return res.status(404).json({ error: 'Saved report not found.' });
      list.splice(idx, 1);
    }
    return res.json({ message: 'Saved screening log deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
