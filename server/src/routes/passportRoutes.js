import express from 'express';
import { isDbConnected } from '../config/db.js';
import { BusinessProfile } from '../models/BusinessProfile.js';
import { Transaction } from '../models/Transaction.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { FinancialPassport } from '../models/FinancialPassport.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { summarizeTransactions } from '../utils/financialMath.js';

const router = express.Router();

const PASSPORT_DISCLAIMER =
  'This is a self-reported business planning report, not an official credit score, bank statement, verification certificate, or loan approval.';

async function assemblePassportData(userId) {
  let profile;
  let transactions;
  let savingsGoals;
  let history;

  if (isDbConnected()) {
    [profile, transactions, savingsGoals, history] = await Promise.all([
      BusinessProfile.findOne({ userId }).lean(),
      Transaction.find({ userId }).sort({ date: 1 }).lean(),
      SavingsGoal.find({ userId }).lean(),
      FinancialPassport.find({ userId }).sort({ generatedAt: -1 }).limit(5).lean(),
    ]);
  } else {
    await demoStore.ensureSeeded();
    profile = demoStore.profiles.find((p) => String(p.userId) === userId) || null;
    transactions = demoStore.transactions
      .filter((t) => String(t.userId) === userId)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    savingsGoals = demoStore.savingsGoals.filter((g) => String(g.userId) === userId);
    history = demoStore.passports
      .filter((p) => String(p.userId) === userId)
      .sort((a, b) => new Date(b.generatedAt) - new Date(a.generatedAt))
      .slice(0, 5);
  }

  const summary = summarizeTransactions(transactions);
  const totalTarget = savingsGoals.reduce((acc, g) => acc + (g.targetAmount || 0), 0);
  const totalSaved = savingsGoals.reduce((acc, g) => acc + (g.currentSaved || 0), 0);
  const savingsProgressPercent =
    totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const firstMonth = summary.monthlySeries[0]?.month || 'N/A';
  const lastMonth = summary.monthlySeries[summary.monthlySeries.length - 1]?.month || 'N/A';
  const reportPeriodLabel =
    summary.monthlySeries.length > 0 ? `${firstMonth} – ${lastMonth}` : 'No entries recorded yet';

  const plainLanguageSummary =
    summary.totals.transactionCount > 0
      ? `${profile?.businessName || 'This micro-business'} recorded ${summary.totals.transactionCount} entries across ${summary.consistency.activeMonthsInLast6} of the last 6 months (${summary.provenance.summary}). Average monthly recorded sales are ₹${summary.averages.monthlyIncome.toLocaleString('en-IN')}, average monthly expenses are ₹${summary.averages.monthlyExpense.toLocaleString('en-IN')}, leaving an estimated average monthly surplus of ₹${summary.averages.monthlySurplus.toLocaleString('en-IN')}. Cash flow shows ${summary.variability.label.toLowerCase()}.`
      : 'No income or expense entries have been recorded yet. Add entries in the Income & Expense Manager to generate a meaningful self-reported Financial Passport.';

  return {
    passport: {
      reportPeriodLabel,
      businessSnapshot: {
        displayName: profile?.displayName || 'Entrepreneur',
        businessName: profile?.businessName || 'Not specified yet',
        category: profile?.category || 'other',
        cityState: profile ? `${profile.city}, ${profile.state}` : 'Not specified',
        operatingPeriodMonths: profile?.operatingPeriodMonths ?? 0,
      },
      metrics: {
        ...summary.totals,
        avgMonthlyIncome: summary.averages.monthlyIncome,
        avgMonthlyExpense: summary.averages.monthlyExpense,
        avgMonthlySurplus: summary.averages.monthlySurplus,
        activeMonthsInLast6: summary.consistency.activeMonthsInLast6,
        recordCompletenessIndicator: summary.consistency.recordCompletenessIndicator,
        completenessExplanation: summary.consistency.completenessExplanation,
        variabilityLabel: summary.variability.label,
        coefficientOfVariationPercent: summary.variability.coefficientOfVariationPercent,
        savingsProgressPercent,
        totalSaved,
        totalTarget,
      },
      monthlySeries: summary.monthlySeries,
      expenseByCategory: summary.expenseByCategory,
      dataProvenance: summary.provenance.summary,
      provenanceBreakdown: summary.provenance,
      plainLanguageSummary,
      disclaimer: PASSPORT_DISCLAIMER,
      generatedAt: new Date().toISOString(),
    },
    history,
  };
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const data = await assemblePassportData(req.user.id);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const { passport } = await assemblePassportData(req.user.id);

    const snapshotDoc = {
      userId: req.user.id,
      reportPeriodLabel: passport.reportPeriodLabel,
      businessSnapshot: passport.businessSnapshot,
      metrics: {
        totalIncome: passport.metrics.totalIncome,
        totalExpense: passport.metrics.totalExpense,
        avgMonthlyIncome: passport.metrics.avgMonthlyIncome,
        avgMonthlyExpense: passport.metrics.avgMonthlyExpense,
        avgMonthlySurplus: passport.metrics.avgMonthlySurplus,
        activeMonthsInLast6: passport.metrics.activeMonthsInLast6,
        recordCompletenessIndicator: passport.metrics.recordCompletenessIndicator,
        variabilityLabel: passport.metrics.variabilityLabel,
        savingsProgressPercent: passport.metrics.savingsProgressPercent,
      },
      dataProvenance: passport.dataProvenance,
      plainLanguageSummary: passport.plainLanguageSummary,
      disclaimer: PASSPORT_DISCLAIMER,
      generatedAt: new Date(),
    };

    let saved;
    if (isDbConnected()) {
      saved = await FinancialPassport.create(snapshotDoc);
    } else {
      await demoStore.ensureSeeded();
      saved = { _id: demoStore.genId(), ...snapshotDoc, createdAt: new Date(), updatedAt: new Date() };
      demoStore.passports.unshift(saved);
    }

    return res.status(201).json({ passport, savedSnapshot: saved });
  } catch (err) {
    return next(err);
  }
});

export default router;
