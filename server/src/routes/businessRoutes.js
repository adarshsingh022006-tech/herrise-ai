import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { BusinessProfile } from '../models/BusinessProfile.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { User } from '../models/User.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth, setAuthCookie, signAuthToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';

const router = express.Router();

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  preferredLanguage: z.enum(['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn']).optional(),
  businessName: z.string().trim().min(2).max(120),
  category: z.enum([
    'tailoring',
    'tiffin_service',
    'beauty_services',
    'homemade_products',
    'local_retail',
    'small_services',
    'other',
  ]),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  operatingPeriodMonths: z.coerce.number().min(0).max(600),
  approxMonthlySales: z.coerce.number().min(0).max(100000000),
  approxMonthlyExpenses: z.coerce.number().min(0).max(100000000),
  financialGoals: z.array(z.string().trim().min(1).max(140)).max(8).optional().default([]),
});

const savingsGoalSchema = z.object({
  title: z.string().trim().min(2).max(120),
  targetAmount: z.coerce.number().positive('Target amount must be greater than zero'),
  currentSaved: z.coerce.number().min(0, 'Saved amount cannot be negative').default(0),
  targetDate: z.string().optional().nullable(),
});

router.get('/profile', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let profile;
    let savingsGoals;
    if (isDbConnected()) {
      [profile, savingsGoals] = await Promise.all([
        BusinessProfile.findOne({ userId }).lean(),
        SavingsGoal.find({ userId }).sort({ createdAt: -1 }).lean(),
      ]);
    } else {
      await demoStore.ensureSeeded();
      profile = demoStore.profiles.find((p) => String(p.userId) === userId) || null;
      savingsGoals = demoStore.savingsGoals.filter((g) => String(g.userId) === userId);
    }

    return res.json({ profile, savingsGoals });
  } catch (err) {
    return next(err);
  }
});

router.put('/profile', requireAuth, validateBody(profileSchema), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { preferredLanguage, ...profileFields } = req.validated;

    let profile;
    if (isDbConnected()) {
      profile = await BusinessProfile.findOneAndUpdate(
        { userId },
        {
          $set: {
            ...profileFields,
            userId,
            dataProvenance: req.user.isDemoAccount ? 'demo' : 'self-reported',
          },
        },
        { new: true, upsert: true, runValidators: true }
      ).lean();

      const userUpdates = { onboardingCompleted: true };
      if (preferredLanguage) userUpdates.preferredLanguage = preferredLanguage;
      await User.findByIdAndUpdate(userId, { $set: userUpdates });
    } else {
      await demoStore.ensureSeeded();
      const existing = demoStore.profiles.find((p) => String(p.userId) === userId);
      if (existing) {
        Object.assign(existing, profileFields, { updatedAt: new Date() });
        profile = existing;
      } else {
        profile = {
          _id: demoStore.genId(),
          userId,
          ...profileFields,
          dataProvenance: req.user.isDemoAccount ? 'demo' : 'self-reported',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        demoStore.profiles.push(profile);
      }
      const user = demoStore.findUserById(userId);
      if (user) {
        user.onboardingCompleted = true;
        if (preferredLanguage) user.preferredLanguage = preferredLanguage;
        setAuthCookie(res, signAuthToken(user, profile), req);
      }
    }

    return res.json({ profile, onboardingCompleted: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/savings-goals', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let goals;
    if (isDbConnected()) {
      goals = await SavingsGoal.find({ userId }).sort({ createdAt: -1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      goals = demoStore.savingsGoals.filter((g) => String(g.userId) === userId);
    }
    return res.json({ savingsGoals: goals });
  } catch (err) {
    return next(err);
  }
});

router.post('/savings-goals', requireAuth, validateBody(savingsGoalSchema), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const payload = {
      ...req.validated,
      userId,
      targetDate: req.validated.targetDate ? new Date(req.validated.targetDate) : null,
      provenance: req.user.isDemoAccount ? 'demo' : 'self-reported',
    };

    let goal;
    if (isDbConnected()) {
      goal = await SavingsGoal.create(payload);
    } else {
      goal = { _id: demoStore.genId(), ...payload, createdAt: new Date(), updatedAt: new Date() };
      demoStore.savingsGoals.unshift(goal);
    }
    return res.status(201).json({ savingsGoal: goal });
  } catch (err) {
    return next(err);
  }
});

router.patch('/savings-goals/:id', requireAuth, validateBody(savingsGoalSchema.partial()), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const updates = { ...req.validated };
    if (updates.targetDate) updates.targetDate = new Date(updates.targetDate);

    let goal;
    if (isDbConnected()) {
      goal = await SavingsGoal.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
    } else {
      goal = demoStore.savingsGoals.find(
        (g) => String(g._id) === id && String(g.userId) === userId
      );
      if (goal) Object.assign(goal, updates, { updatedAt: new Date() });
    }
    if (!goal) return res.status(404).json({ error: 'Savings goal not found.' });
    return res.json({ savingsGoal: goal });
  } catch (err) {
    return next(err);
  }
});

router.delete('/savings-goals/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await SavingsGoal.findOneAndDelete({ _id: id, userId });
      if (!deleted) return res.status(404).json({ error: 'Savings goal not found.' });
    } else {
      const idx = demoStore.savingsGoals.findIndex(
        (g) => String(g._id) === id && String(g.userId) === userId
      );
      if (idx === -1) return res.status(404).json({ error: 'Savings goal not found.' });
      demoStore.savingsGoals.splice(idx, 1);
    }
    return res.json({ message: 'Savings goal deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
