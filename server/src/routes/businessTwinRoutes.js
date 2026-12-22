import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { BusinessTwinScenario } from '../models/BusinessTwinScenario.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import {
  calculateBusinessTwinSimulation,
  calculateLoanDecisionTwin,
} from '../utils/financialMath.js';
import {
  explainBusinessTwin,
  explainLoanDecisionTwin,
} from '../services/aiCoachService.js';

const router = express.Router();

const LANG_ENUM = ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn'];

const twinInputSchema = z.object({
  title: z.string().trim().max(140).optional().default('Digital Twin Simulation'),
  scenarioType: z.enum(['loan_decision', 'equipment_investment']).optional().default('equipment_investment'),
  currentMonthlyRevenue: z.coerce.number().min(0).max(100000000).optional().default(0),
  variableExpenses: z.coerce.number().min(0).max(100000000).optional().default(0),
  fixedExpenses: z.coerce.number().min(0).max(100000000).optional().default(0),
  extraInvestment: z.coerce.number().min(0).max(100000000).optional().default(0),
  additionalMonthlyCosts: z.coerce.number().min(0).max(100000000).optional().default(0),
  expectedSalesChangePercent: z.coerce.number().min(-80).max(300).optional().default(20),
  forecastMonths: z.coerce.number().int().min(1).max(36).optional().default(6),
  optimisticDeltaPercent: z.coerce.number().min(0).max(100).optional().default(15),
  conservativeDeltaPercent: z.coerce.number().min(0).max(100).optional().default(15),
  language: z.enum(LANG_ENUM).optional().default('en'),
  includeAiExplanation: z.boolean().optional().default(true),
});

const loanDecisionSchema = z.object({
  title: z.string().trim().max(140).optional().default('Loan Decision Twin'),
  loanAmount: z.coerce.number().positive('Loan amount must be positive').max(100000000),
  interestRate: z.coerce.number().min(0, 'Interest rate cannot be negative').max(100),
  loanDurationMonths: z.coerce.number().int().min(1).max(360),
  currentMonthlyIncome: z.coerce.number().min(0).max(100000000),
  monthlyOperatingExpenses: z.coerce.number().min(0).max(100000000),
  existingCommitments: z.coerce.number().min(0).max(100000000).optional().default(0),
  expectedIncomeImpactPercent: z.coerce.number().min(-80).max(200).optional().default(10),
  bestCaseDeltaPercent: z.coerce.number().min(0).max(100).optional().default(15),
  worstCaseDeltaPercent: z.coerce.number().min(0).max(80).optional().default(20),
  leanMonthDropPercent: z.coerce.number().min(0).max(70).optional().default(25),
  leanMonthsCount: z.coerce.number().int().min(0).max(6).optional().default(3),
  language: z.enum(LANG_ENUM).optional().default('en'),
  includeAiExplanation: z.boolean().optional().default(true),
});

router.post('/simulate', requireAuth, validateBody(twinInputSchema), async (req, res, next) => {
  try {
    const { language, includeAiExplanation, title: _title, scenarioType: _st, ...calcInputs } =
      req.validated;
    const simulation = calculateBusinessTwinSimulation(calcInputs);

    let explanation = null;
    if (includeAiExplanation) {
      explanation = await explainBusinessTwin({
        simulation,
        language,
        aiExternalConsent: req.user.aiExternalConsent,
      });
    }

    return res.json({ simulation, explanation });
  } catch (err) {
    return next(err);
  }
});

router.post('/simulate-loan', requireAuth, validateBody(loanDecisionSchema), async (req, res, next) => {
  try {
    const { language, includeAiExplanation, title: _title, ...calcInputs } = req.validated;
    const simulation = calculateLoanDecisionTwin(calcInputs);

    let explanation = null;
    if (includeAiExplanation) {
      explanation = await explainLoanDecisionTwin({
        simulation,
        language,
        aiExternalConsent: req.user.aiExternalConsent,
      });
    }

    return res.json({ simulation, explanation });
  } catch (err) {
    return next(err);
  }
});

router.get('/scenarios', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const scenarios = isDbConnected()
      ? await BusinessTwinScenario.find({ userId }).sort({ createdAt: -1 }).lean()
      : (await demoStore.ensureSeeded(),
        (demoStore.businessTwinScenarios || []).filter((s) => String(s.userId) === userId));

    return res.json({ scenarios });
  } catch (err) {
    return next(err);
  }
});

router.post('/scenarios', requireAuth, async (req, res, next) => {
  try {
    const isLoanDecision = req.body?.scenarioType === 'loan_decision';
    let payload;
    let simulation;

    if (isLoanDecision) {
      const parsed = loanDecisionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inputs.' });
      }
      const { title, language: _l, includeAiExplanation: _i, ...calcInputs } = parsed.data;
      simulation = calculateLoanDecisionTwin(calcInputs);
      payload = {
        userId: req.user.id,
        title: title || 'Saved Loan Decision Twin',
        scenarioType: 'loan_decision',
        ...calcInputs,
        estimatedEmi: simulation.loanSummary.estimatedEmi,
        normalMonthlyCashFlow: simulation.scenarios.normal.estimatedMonthlyCashFlow,
        worstMonthlyCashFlow: simulation.scenarios.worst.estimatedMonthlyCashFlow,
        provenance: 'self-reported',
      };
    } else {
      const parsed = twinInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inputs.' });
      }
      const { title, language: _l, includeAiExplanation: _i, ...calcInputs } = parsed.data;
      simulation = calculateBusinessTwinSimulation(calcInputs);
      payload = {
        userId: req.user.id,
        title: title || 'Saved Business Twin Scenario',
        scenarioType: 'equipment_investment',
        ...calcInputs,
        expectedMonthlyNetCashFlow: simulation.scenarios.expected.projectedMonthlyNetCashFlow,
        conservativeRecovered: simulation.scenarios.conservative.investmentRecovered,
        expectedBreakEvenMonths: simulation.scenarios.expected.estimatedBreakEvenMonths,
        provenance: 'self-reported',
      };
    }

    let scenario;
    if (isDbConnected()) {
      scenario = await BusinessTwinScenario.create(payload);
    } else {
      await demoStore.ensureSeeded();
      if (!demoStore.businessTwinScenarios) demoStore.businessTwinScenarios = [];
      scenario = {
        _id: demoStore.genId(),
        ...payload,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      demoStore.businessTwinScenarios.unshift(scenario);
    }

    return res.status(201).json({ scenario, simulation });
  } catch (err) {
    return next(err);
  }
});

router.delete('/scenarios/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await BusinessTwinScenario.findOneAndDelete({ _id: id, userId });
      if (!deleted) return res.status(404).json({ error: 'Digital Twin scenario not found.' });
    } else {
      const list = demoStore.businessTwinScenarios || [];
      const idx = list.findIndex((s) => String(s._id) === id && String(s.userId) === userId);
      if (idx === -1) return res.status(404).json({ error: 'Digital Twin scenario not found.' });
      list.splice(idx, 1);
    }
    return res.json({ message: 'Digital Twin scenario removed.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
