import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { BusinessProfile } from '../models/BusinessProfile.js';
import { Transaction } from '../models/Transaction.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { FinancialPassport } from '../models/FinancialPassport.js';
import { LoanScenario } from '../models/LoanScenario.js';
import { GrowthScenario } from '../models/GrowthScenario.js';
import { AIConversation } from '../models/AIConversation.js';
import { ConsultationBooking } from '../models/ConsultationBooking.js';
import { BusinessTwinScenario } from '../models/BusinessTwinScenario.js';
import { FraudCheckReport } from '../models/FraudCheckReport.js';
import { CommunityGroup } from '../models/CommunityGroup.js';
import { demoStore } from '../services/demoStore.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';

const router = express.Router();

const LANG_ENUM = ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn'];

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please provide a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
  preferredLanguage: z.enum(LANG_ENUM).optional().default('en'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const demoLoginSchema = z.object({
  role: z.enum(['entrepreneur', 'mentor', 'admin']).default('entrepreneur'),
});

const preferencesSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  preferredLanguage: z.enum(LANG_ENUM).optional(),
  aiExternalConsent: z.boolean().optional(),
});

function serializeUser(user) {
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    preferredLanguage: user.preferredLanguage || 'en',
    onboardingCompleted: Boolean(user.onboardingCompleted),
    aiExternalConsent: Boolean(user.aiExternalConsent),
    isDemoAccount: Boolean(user.isDemoAccount),
  };
}

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, preferredLanguage } = req.validated;
    const normalizedEmail = email.toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);

    let createdUser;
    if (isDbConnected()) {
      const exists = await User.findOne({ email: normalizedEmail });
      if (exists) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      createdUser = await User.create({
        name,
        email: normalizedEmail,
        passwordHash,
        role: 'entrepreneur',
        preferredLanguage,
        onboardingCompleted: false,
        aiExternalConsent: false,
        isDemoAccount: false,
      });
    } else {
      await demoStore.ensureSeeded();
      if (demoStore.findUserByEmail(normalizedEmail)) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      createdUser = {
        _id: demoStore.genId(),
        name,
        email: normalizedEmail,
        passwordHash,
        role: 'entrepreneur',
        preferredLanguage,
        onboardingCompleted: false,
        aiExternalConsent: false,
        isDemoAccount: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      demoStore.users.push(createdUser);
    }

    const token = signAuthToken(createdUser);
    setAuthCookie(res, token, req);

    return res.status(201).json({
      user: serializeUser(createdUser),
      storageMode: isDbConnected() ? 'mongodb' : 'non-persistent-preview',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validated;
    const normalizedEmail = email.toLowerCase();

    let user;
    if (isDbConnected()) {
      user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    } else {
      await demoStore.ensureSeeded();
      user = demoStore.findUserByEmail(normalizedEmail);
    }

    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      if (!user && !isDbConnected()) {
        return res.status(401).json({
          error:
            'Account not found in this Non-Persistent Preview instance (no MongoDB connected). Please register again or use Instant Demo Access.',
        });
      }
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token, req);

    return res.json({
      user: serializeUser(user),
      storageMode: isDbConnected() ? 'mongodb' : 'non-persistent-preview',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/demo-login', validateBody(demoLoginSchema), async (req, res, next) => {
  try {
    const { role } = req.validated;
    const emailByRole = {
      entrepreneur: 'asha@herrise.demo',
      mentor: 'mentor@herrise.demo',
      admin: 'admin@herrise.demo',
    };
    const targetEmail = emailByRole[role];

    let user;
    if (isDbConnected()) {
      user = await User.findOne({ email: targetEmail });
    } else {
      await demoStore.ensureSeeded();
      user = demoStore.findUserByEmail(targetEmail);
    }

    if (!user) {
      return res.status(404).json({
        error: 'Demo account is not seeded in MongoDB yet. Run npm run seed first.',
      });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token, req);

    return res.json({
      user: serializeUser(user),
      storageMode: isDbConnected() ? 'mongodb' : 'non-persistent-preview',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res, req);
  return res.json({ message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({
    user: req.user,
    storageMode: isDbConnected() ? 'mongodb' : 'non-persistent-preview',
  });
});

router.patch('/preferences', requireAuth, validateBody(preferencesSchema), async (req, res, next) => {
  try {
    const updates = req.validated;
    let user;
    if (isDbConnected()) {
      user = await User.findByIdAndUpdate(
        req.user.id,
        { $set: updates },
        { new: true }
      );
    } else {
      await demoStore.ensureSeeded();
      user = demoStore.findUserById(req.user.id);
      if (user) {
        Object.assign(user, updates, { updatedAt: new Date() });
        const profile = demoStore.profiles.find((p) => String(p.userId) === req.user.id) || null;
        setAuthCookie(res, signAuthToken(user, profile), req);
      }
    }
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/demo-records', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    if (isDbConnected()) {
      await Promise.all([
        Transaction.deleteMany({ userId }),
        SavingsGoal.deleteMany({ userId }),
        FinancialPassport.deleteMany({ userId }),
        LoanScenario.deleteMany({ userId }),
        GrowthScenario.deleteMany({ userId }),
        AIConversation.deleteMany({ userId }),
        ConsultationBooking.deleteMany({ userId }),
        BusinessTwinScenario.deleteMany({ userId }),
        FraudCheckReport.deleteMany({ userId }),
        CommunityGroup.deleteMany({ userId }),
      ]);
    } else {
      demoStore.transactions = demoStore.transactions.filter((t) => String(t.userId) !== userId);
      demoStore.savingsGoals = demoStore.savingsGoals.filter((g) => String(g.userId) !== userId);
      demoStore.passports = demoStore.passports.filter((p) => String(p.userId) !== userId);
      demoStore.loanScenarios = demoStore.loanScenarios.filter((l) => String(l.userId) !== userId);
      demoStore.growthScenarios = demoStore.growthScenarios.filter((g) => String(g.userId) !== userId);
      demoStore.aiConversations = demoStore.aiConversations.filter((c) => String(c.userId) !== userId);
      demoStore.bookings = demoStore.bookings.filter((b) => String(b.userId) !== userId);
      demoStore.businessTwinScenarios = (demoStore.businessTwinScenarios || []).filter(
        (s) => String(s.userId) !== userId
      );
      demoStore.fraudReports = (demoStore.fraudReports || []).filter(
        (r) => String(r.userId) !== userId
      );
      demoStore.communityGroups = (demoStore.communityGroups || []).filter(
        (g) => String(g.userId) !== userId
      );
    }

    return res.json({
      message: 'Your recorded transactions, simulations, passport reports, AI chat history, and bookings have been deleted.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
