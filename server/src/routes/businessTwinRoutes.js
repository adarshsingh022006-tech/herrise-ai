import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { BusinessTwinScenario } from '../models/BusinessTwinScenario.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { calculateBusinessTwinSimulation } from '../utils/financialMath.js';
import { explainBusinessTwin } from '../services/aiCoachService.js';

const router = express.Router();

const twinInputSchema = z.object({
  title: z.string().trim().max(140).optional().default('Digital Twin Simulation'),
  currentMonthlyRevenue: z.coerce.number().min(0).max(100000000),
  variableExpenses: z.coerce.number().min(0).max(100000000),
  fixedExpenses: z.coerce.number().min(0).max(100000000),
  extraInvestment: z.coerce.number().min(0).max(100000000).optional().default(0),
  additionalMonthlyCosts: z.coerce.number().min(0).max(100000000).optional().default(0),
  expectedSalesChangePercent: z.coerce.number().min(-80).max(300),
  forecastMonths: z.coerce.number().int().min(1).max(36).optional().default(6),
  optimisticDeltaPercent: z.coerce.number().min(0).max(100).optional().default(15),
  conservativeDeltaPercent: z.coerce.number().min(0).max(100).optional().default(15),
  language: z.enum(['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn']).optional().default('en'),
  includeAiExplanation: z.boolean().optional().default(true),
});

router.post('/simulate', requireAuth, validateBody(twinInputSchema), async (req, res, next) => {
  try {
    const { language, includeAiExplanation, title: _title, ...calcInputs } = req.validated;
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

router.post('/scenarios', requireAuth, validateBody(twinInputSchema), async (req, res, next) => {
  try {
    const { title, language: _lang, includeAiExplanation: _inc, ...calcInputs } = req.validated;
    const simulation = calculateBusinessTwinSimulation(calcInputs);

    const payload = {
      userId: req.user.id,
      title: title || 'Saved Business Twin Scenario',
      ...calcInputs,
      expectedMonthlyNetCashFlow: simulation.scenarios.expected.projectedMonthlyNetCashFlow,
      conservativeRecovered: simulation.scenarios.conservative.investmentRecovered,
      expectedBreakEvenMonths: simulation.scenarios.expected.estimatedBreakEvenMonths,
      provenance: 'self-reported',
    };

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
