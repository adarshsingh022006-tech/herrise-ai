import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEMI,
  calculateGrowthSimulation,
  calculateStressSimulation,
  summarizeTransactions,
} from '../src/utils/financialMath.js';

test('EMI calculation matches ₹50,000 at 12% for 12 months benchmark', () => {
  const result = calculateEMI({
    principal: 50000,
    annualRate: 12,
    tenureMonths: 12,
    processingFee: 500,
  });

  assert.equal(result.monthlyEmi, 4442);
  assert.equal(result.totalScheduledRepayments, 53309);
  assert.equal(result.totalInterest, 3309);
  assert.equal(result.totalAmountWithFee, 53809);
  assert.equal(result.schedule.length, 12);
  assert.equal(result.schedule[0].openingBalance, 50000);
  assert.equal(result.schedule[11].closingBalance, 0);
});

test('Zero-interest EMI calculation uses P/n exactly with zero total interest', () => {
  const result = calculateEMI({
    principal: 24000,
    annualRate: 0,
    tenureMonths: 12,
    processingFee: 0,
  });

  assert.equal(result.monthlyEmi, 2000);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.totalScheduledRepayments, 24000);
  assert.equal(result.schedule[11].closingBalance, 0);
});

test('EMI calculator rejects negative principal, rate, or fee', () => {
  assert.throws(() => calculateEMI({ principal: -1000, annualRate: 12, tenureMonths: 12 }));
  assert.throws(() => calculateEMI({ principal: 10000, annualRate: -2, tenureMonths: 12 }));
  assert.throws(() =>
    calculateEMI({ principal: 10000, annualRate: 12, tenureMonths: 12, processingFee: -50 })
  );
});

test('Repayment stress simulation flags negative cash flow on sharp revenue drops', () => {
  const stress = calculateStressSimulation({
    monthlySales: 40000,
    monthlyExpenses: 28000,
    householdObligations: 6000,
    existingDebtObligations: 0,
    proposedEmi: 5000,
    revenueDropPercent: 25,
    seasonalAdjustmentPercent: 0,
    savingsBuffer: 15000,
  });

  assert.equal(stress.scenarios.length, 4);
  assert.equal(stress.customScenario.projectedSales, 30000);
  assert.equal(stress.customScenario.estimatedMonthlySurplusAfterObligations, -9000);
  assert.equal(stress.customScenario.negativeCashFlowWarning, true);
  assert.equal(stress.customScenario.cashFlowStatus, 'deficit');
});

test('Business growth planner compares best, base, and worst scenarios', () => {
  const growth = calculateGrowthSimulation({
    currentSalesVolume: 300,
    averageSaleValue: 150,
    operatingCosts: 30000,
    expansionCost: 25000,
    salesChangePercent: 20,
    expenseChangePercent: 10,
    seasonalFluctuationPercent: 10,
  });

  assert.equal(growth.baseline.currentRevenue, 45000);
  assert.equal(growth.baseline.currentMonthlySurplus, 15000);
  assert.ok(growth.scenarios.best.projectedMonthlySurplus > growth.scenarios.base.projectedMonthlySurplus);
  assert.ok(growth.scenarios.base.projectedMonthlySurplus > growth.scenarios.worst.projectedMonthlySurplus);
});

test('Transaction summary aggregates monthly totals and provenance accurately', () => {
  const summary = summarizeTransactions([
    { date: '2026-09-05', type: 'income', amount: 20000, category: 'sales', provenance: 'demo' },
    { date: '2026-09-08', type: 'expense', amount: 8000, category: 'stock_materials', provenance: 'demo' },
    { date: '2026-10-05', type: 'income', amount: 25000, category: 'sales', provenance: 'self-reported' },
  ]);

  assert.equal(summary.totals.totalIncome, 45000);
  assert.equal(summary.totals.totalExpense, 8000);
  assert.equal(summary.totals.totalSurplus, 37000);
  assert.equal(summary.provenance.demoCount, 2);
  assert.equal(summary.provenance.selfReportedCount, 1);
  assert.equal(summary.monthlySeries.length, 2);
});
