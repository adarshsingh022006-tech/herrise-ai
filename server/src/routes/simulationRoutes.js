import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { LoanScenario } from '../models/LoanScenario.js';
import { GrowthScenario } from '../models/GrowthScenario.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import {
  calculateEMI,
  calculateGrowthSimulation,
  calculateStressSimulation,
} from '../utils/financialMath.js';

const router = express.Router();

const emiInputSchema = z.object({
  principal: z.coerce.number().positive('Principal must be positive').max(50000000),
  annualRate: z.coerce.number().min(0, 'Rate cannot be negative').max(100),
  tenureMonths: z.coerce.number().int().min(1).max(360),
  processingFee: z.coerce.number().min(0, 'Fee cannot be negative').max(5000000).optional().default(0),
});

const saveLoanScenarioSchema = emiInputSchema.extend({
  name: z.string().trim().min(2).max(100),
});

const stressInputSchema = z.object({
  monthlySales: z.coerce.number().min(0),
  monthlyExpenses: z.coerce.number().min(0),
  householdObligations: z.coerce.number().min(0).optional().default(0),
  existingDebtObligations: z.coerce.number().min(0).optional().default(0),
  proposedEmi: z.coerce.number().min(0).optional().default(0),
  revenueDropPercent: z.coerce.number().min(0).max(95).optional().default(20),
  seasonalAdjustmentPercent: z.coerce.number().min(-50).max(50).optional().default(0),
  savingsBuffer: z.coerce.number().min(0).optional().default(0),
});

const growthInputSchema = z.object({
  title: z.string().trim().max(120).optional().default('Growth Illustration'),
  currentSalesVolume: z.coerce.number().min(0),
  averageSaleValue: z.coerce.number().min(0),
  operatingCosts: z.coerce.number().min(0),
  expansionCost: z.coerce.number().min(0).optional().default(0),
  salesChangePercent: z.coerce.number().min(-80).max(300),
  expenseChangePercent: z.coerce.number().min(-50).max(300),
  seasonalFluctuationPercent: z.coerce.number().min(0).max(60).optional().default(10),
  save: z.boolean().optional().default(false),
});

router.post('/loans/simulate', validateBody(emiInputSchema), (req, res) => {
  const result = calculateEMI(req.validated);
  return res.json({ simulation: result });
});

router.get('/loans/scenarios', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let scenarios;
    if (isDbConnected()) {
      scenarios = await LoanScenario.find({ userId }).sort({ createdAt: -1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      scenarios = demoStore.loanScenarios
        .filter((s) => String(s.userId) === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.json({ scenarios });
  } catch (err) {
    return next(err);
  }
});

router.post('/loans/scenarios', requireAuth, validateBody(saveLoanScenarioSchema), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name, ...emiInputs } = req.validated;
    const calc = calculateEMI(emiInputs);

    const payload = {
      userId,
      name,
      ...emiInputs,
      monthlyEmi: calc.monthlyEmi,
      totalInterest: calc.totalInterest,
      totalScheduledRepayments: calc.totalScheduledRepayments,
      totalAmountWithFee: calc.totalAmountWithFee,
      provenance: 'self-reported',
    };

    let scenario;
    if (isDbConnected()) {
      scenario = await LoanScenario.create(payload);
    } else {
      await demoStore.ensureSeeded();
      scenario = { _id: demoStore.genId(), ...payload, createdAt: new Date(), updatedAt: new Date() };
      demoStore.loanScenarios.unshift(scenario);
    }

    return res.status(201).json({ scenario, simulation: calc });
  } catch (err) {
    return next(err);
  }
});

router.delete('/loans/scenarios/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await LoanScenario.findOneAndDelete({ _id: id, userId });
      if (!deleted) return res.status(404).json({ error: 'Loan scenario not found.' });
    } else {
      const idx = demoStore.loanScenarios.findIndex(
        (s) => String(s._id) === id && String(s.userId) === userId
      );
      if (idx === -1) return res.status(404).json({ error: 'Loan scenario not found.' });
      demoStore.loanScenarios.splice(idx, 1);
    }
    return res.json({ message: 'Scenario removed.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/loans/stress-simulate', requireAuth, validateBody(stressInputSchema), (req, res) => {
  const stress = calculateStressSimulation(req.validated);
  return res.json({ stress });
});

router.get('/growth/scenarios', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let scenarios;
    if (isDbConnected()) {
      scenarios = await GrowthScenario.find({ userId }).sort({ createdAt: -1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      scenarios = demoStore.growthScenarios
        .filter((s) => String(s.userId) === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.json({ scenarios });
  } catch (err) {
    return next(err);
  }
});

router.post('/growth/simulate', requireAuth, validateBody(growthInputSchema), async (req, res, next) => {
  try {
    const { save, title, ...inputs } = req.validated;
    const growth = calculateGrowthSimulation(inputs);

    let savedScenario = null;
    if (save) {
      const payload = {
        userId: req.user.id,
        title,
        ...inputs,
        projectedMonthlySurplusBase: growth.scenarios.base.projectedMonthlySurplus,
        breakEvenMonthsBase: growth.scenarios.base.breakEvenMonths,
        provenance: 'self-reported',
      };
      if (isDbConnected()) {
        savedScenario = await GrowthScenario.create(payload);
      } else {
        await demoStore.ensureSeeded();
        savedScenario = {
          _id: demoStore.genId(),
          ...payload,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        demoStore.growthScenarios.unshift(savedScenario);
      }
    }

    return res.json({ growth, savedScenario });
  } catch (err) {
    return next(err);
  }
});

export default router;
