/**
 * Reusable financial calculation helpers for HerRise AI.
 * Educational and planning illustrations only — not regulated credit/APR disclosures.
 */

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function roundDisplay(value) {
  return Math.round(Number(value));
}

/**
 * Fixed annual nominal rate with monthly reducing balance EMI calculation.
 * r = annualRate / 12 / 100
 * EMI = P * r * (1+r)^n / ((1+r)^n - 1), or P/n when r === 0.
 * Maintains full floating-point precision internally and rounds for display.
 */
export function calculateEMI({
  principal,
  annualRate,
  tenureMonths,
  processingFee = 0,
}) {
  const P = Number(principal);
  const rate = Number(annualRate);
  const n = Math.trunc(Number(tenureMonths));
  const fee = Number(processingFee || 0);

  if (!Number.isFinite(P) || P <= 0) {
    throw new Error('Principal must be a positive number.');
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    throw new Error('Annual nominal interest rate must be between 0 and 100.');
  }
  if (!Number.isFinite(n) || n < 1 || n > 360) {
    throw new Error('Loan tenure must be between 1 and 360 months.');
  }
  if (!Number.isFinite(fee) || fee < 0) {
    throw new Error('Processing fee cannot be negative.');
  }

  const r = rate / 12 / 100;
  let exactEmi;
  if (r === 0) {
    exactEmi = P / n;
  } else {
    const factor = Math.pow(1 + r, n);
    exactEmi = (P * r * factor) / (factor - 1);
  }

  let balance = P;
  let totalInterestExact = 0;
  let totalPrincipalPaidExact = 0;
  const schedule = [];

  for (let month = 1; month <= n; month += 1) {
    const openingBalance = balance;
    const interestExact = r === 0 ? 0 : openingBalance * r;
    let principalExact = exactEmi - interestExact;
    let installmentExact = exactEmi;

    // Ensure final installment clears residual floating-point balance cleanly
    if (month === n) {
      principalExact = openingBalance;
      installmentExact = principalExact + interestExact;
    }

    const closingBalance = Math.max(0, openingBalance - principalExact);
    totalInterestExact += interestExact;
    totalPrincipalPaidExact += principalExact;
    balance = closingBalance;

    schedule.push({
      month,
      openingBalance: round2(openingBalance),
      emi: round2(installmentExact),
      principalPaid: round2(principalExact),
      interestPaid: round2(interestExact),
      closingBalance: round2(closingBalance),
    });
  }

  const totalScheduledRepaymentsExact = totalPrincipalPaidExact + totalInterestExact;
  const totalWithFeeExact = totalScheduledRepaymentsExact + fee;

  return {
    inputs: {
      principal: round2(P),
      annualRate: round2(rate),
      tenureMonths: n,
      processingFee: round2(fee),
    },
    interestModel: 'Fixed annual nominal rate with monthly reducing balance',
    monthlyEmiExact: exactEmi,
    monthlyEmi: roundDisplay(exactEmi),
    monthlyEmiPrecise: round2(exactEmi),
    totalInterest: roundDisplay(totalInterestExact),
    totalInterestPrecise: round2(totalInterestExact),
    totalScheduledRepayments: roundDisplay(totalScheduledRepaymentsExact),
    totalScheduledRepaymentsPrecise: round2(totalScheduledRepaymentsExact),
    totalAmountWithFee: roundDisplay(totalWithFeeExact),
    totalAmountWithFeePrecise: round2(totalWithFeeExact),
    schedule,
    disclaimer:
      'Illustration only. Actual borrowing terms, fees, eligibility, lender disclosures, and approval may differ.',
  };
}

/**
 * Evaluates cash-flow stress across revenue drop scenarios without recommending
 * a universal safe borrowing limit or guaranteed affordability.
 */
export function calculateStressSimulation({
  monthlySales,
  monthlyExpenses,
  householdObligations = 0,
  existingDebtObligations = 0,
  proposedEmi = 0,
  revenueDropPercent = 20,
  seasonalAdjustmentPercent = 0,
  savingsBuffer = 0,
}) {
  const sales = Number(monthlySales);
  const expenses = Number(monthlyExpenses);
  const household = Number(householdObligations);
  const existingDebt = Number(existingDebtObligations);
  const emi = Number(proposedEmi);
  const customDrop = Number(revenueDropPercent);
  const seasonal = Number(seasonalAdjustmentPercent);
  const buffer = Number(savingsBuffer);

  const values = [sales, expenses, household, existingDebt, emi, buffer];
  if (values.some((v) => !Number.isFinite(v) || v < 0)) {
    throw new Error('Financial inputs must be non-negative numbers.');
  }
  if (!Number.isFinite(customDrop) || customDrop < 0 || customDrop > 95) {
    throw new Error('Revenue drop percentage must be between 0% and 95%.');
  }
  if (!Number.isFinite(seasonal) || seasonal < -50 || seasonal > 50) {
    throw new Error('Seasonal adjustment must be between -50% and +50%.');
  }

  const totalFixedObligations = expenses + household + existingDebt;

  function buildScenario(label, dropPct, seasonalPct = 0) {
    const adjustedSales = Math.max(0, sales * (1 - dropPct / 100) * (1 + seasonalPct / 100));
    const surplusBeforeProposedEmi = adjustedSales - totalFixedObligations;
    const surplusAfterProposedEmi = surplusBeforeProposedEmi - emi;
    const bufferMonthsCovered =
      surplusAfterProposedEmi < 0 && buffer > 0
        ? round2(buffer / Math.abs(surplusAfterProposedEmi))
        : null;

    let cashFlowStatus = 'positive';
    if (surplusAfterProposedEmi < 0) {
      cashFlowStatus = 'deficit';
    } else if (surplusAfterProposedEmi < emi * 0.25) {
      cashFlowStatus = 'tight';
    }

    return {
      label,
      revenueDropPercent: round2(dropPct),
      seasonalAdjustmentPercent: round2(seasonalPct),
      projectedSales: roundDisplay(adjustedSales),
      totalObligationsBeforeNewEmi: roundDisplay(totalFixedObligations),
      surplusBeforeProposedEmi: roundDisplay(surplusBeforeProposedEmi),
      proposedEmi: roundDisplay(emi),
      estimatedMonthlySurplusAfterObligations: roundDisplay(surplusAfterProposedEmi),
      negativeCashFlowWarning: surplusAfterProposedEmi < 0,
      cashFlowStatus,
      bufferMonthsCovered,
    };
  }

  const scenarios = [
    buildScenario('Current Baseline (0% drop)', 0, 0),
    buildScenario('Mild Dip (-10% sales)', 10, seasonal),
    buildScenario('Moderate Dip (-20% sales)', 20, seasonal),
    buildScenario('Severe Dip (-30% sales)', 30, seasonal),
  ];

  const customScenario = buildScenario(
    `Custom Scenario (-${round2(customDrop)}% sales${seasonal !== 0 ? `, ${seasonal > 0 ? '+' : ''}${round2(seasonal)}% seasonal` : ''})`,
    customDrop,
    seasonal
  );

  return {
    inputs: {
      monthlySales: roundDisplay(sales),
      monthlyExpenses: roundDisplay(expenses),
      householdObligations: roundDisplay(household),
      existingDebtObligations: roundDisplay(existingDebt),
      proposedEmi: roundDisplay(emi),
      revenueDropPercent: round2(customDrop),
      seasonalAdjustmentPercent: round2(seasonal),
      savingsBuffer: roundDisplay(buffer),
    },
    customScenario,
    scenarios,
    assumptions: [
      'Assumes business operating expenses, household obligations, and existing debt stay constant when monthly sales dip.',
      'Does not evaluate lender eligibility, credit history, or personal emergency risk.',
      'Use your own judgment on whether remaining surplus leaves enough cushion for unexpected family or business costs.',
    ],
  };
}

/**
 * Scenario-based Business Growth Planner (Best / Base / Worst illustrative projections).
 */
export function calculateGrowthSimulation({
  currentSalesVolume,
  averageSaleValue,
  operatingCosts,
  expansionCost = 0,
  salesChangePercent = 20,
  expenseChangePercent = 10,
  seasonalFluctuationPercent = 10,
}) {
  const volume = Number(currentSalesVolume);
  const avgPrice = Number(averageSaleValue);
  const opCosts = Number(operatingCosts);
  const capex = Number(expansionCost);
  const salesGrowth = Number(salesChangePercent);
  const expenseGrowth = Number(expenseChangePercent);
  const seasonal = Number(seasonalFluctuationPercent);

  if ([volume, avgPrice, opCosts, capex].some((v) => !Number.isFinite(v) || v < 0)) {
    throw new Error('Volume, prices, costs, and expansion cost must be non-negative numbers.');
  }
  if (!Number.isFinite(salesGrowth) || salesGrowth < -80 || salesGrowth > 300) {
    throw new Error('Estimated sales change must be between -80% and +300%.');
  }
  if (!Number.isFinite(expenseGrowth) || expenseGrowth < -50 || expenseGrowth > 300) {
    throw new Error('Estimated expense change must be between -50% and +300%.');
  }
  if (!Number.isFinite(seasonal) || seasonal < 0 || seasonal > 60) {
    throw new Error('Seasonal fluctuation must be between 0% and 60%.');
  }

  const currentRevenue = volume * avgPrice;
  const currentSurplus = currentRevenue - opCosts;

  function project(name, salesPct, expPct) {
    const projectedRevenue = Math.max(0, currentRevenue * (1 + salesPct / 100));
    const projectedExpenses = Math.max(0, opCosts * (1 + expPct / 100));
    const projectedSurplus = projectedRevenue - projectedExpenses;
    const monthlyGain = projectedSurplus - currentSurplus;

    let breakEvenMonths = null;
    if (capex === 0) {
      breakEvenMonths = 0;
    } else if (monthlyGain > 0) {
      breakEvenMonths = round2(capex / monthlyGain);
    }

    return {
      name,
      salesChangePercent: round2(salesPct),
      expenseChangePercent: round2(expPct),
      projectedRevenue: roundDisplay(projectedRevenue),
      projectedExpenses: roundDisplay(projectedExpenses),
      projectedMonthlySurplus: roundDisplay(projectedSurplus),
      incrementalMonthlyGain: roundDisplay(monthlyGain),
      breakEvenMonths,
    };
  }

  const baseCase = project('Base Case (User Assumption)', salesGrowth, expenseGrowth);
  const bestCase = project(
    'Best Case (+Seasonal Upside)',
    salesGrowth + seasonal,
    Math.max(-50, expenseGrowth - seasonal * 0.25)
  );
  const worstCase = project(
    'Worst Case (-Seasonal Dip)',
    salesGrowth - seasonal,
    expenseGrowth + seasonal * 0.5
  );

  // Build 6-month illustrative trajectory
  const timeline = Array.from({ length: 6 }, (_, idx) => {
    const monthNum = idx + 1;
    const ramp = Math.min(1, monthNum / 3);
    const current = roundDisplay(currentSurplus);
    const base = roundDisplay(currentSurplus + baseCase.incrementalMonthlyGain * ramp);
    const best = roundDisplay(currentSurplus + bestCase.incrementalMonthlyGain * ramp);
    const worst = roundDisplay(currentSurplus + worstCase.incrementalMonthlyGain * ramp);
    return {
      month: `Month ${monthNum}`,
      current,
      base,
      best,
      worst,
    };
  });

  return {
    label: 'Illustrative projections based on your assumptions — not guaranteed outcomes.',
    baseline: {
      currentRevenue: roundDisplay(currentRevenue),
      operatingCosts: roundDisplay(opCosts),
      currentMonthlySurplus: roundDisplay(currentSurplus),
      expansionCost: roundDisplay(capex),
    },
    scenarios: {
      best: bestCase,
      base: baseCase,
      worst: worstCase,
    },
    timeline,
    checklist: [
      `Verify supplier quotes for the ₹${roundDisplay(capex).toLocaleString('en-IN')} expansion cost before committing funds.`,
      'Track weekly customer inquiries or unit orders for 4 weeks to test demand assumptions.',
      'Separate business expansion cash from household emergency reserves.',
      'Re-run the simulation after month 1 with actual sales and cost figures.',
    ],
  };
}

/**
 * Aggregates transactions into dashboard & Financial Passport metrics.
 */
export function summarizeTransactions(transactions = []) {
  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
  const monthMap = new Map();
  const categoryMap = new Map();

  let totalIncome = 0;
  let totalExpense = 0;
  let selfReportedCount = 0;
  let demoCount = 0;

  for (const tx of sorted) {
    const d = new Date(tx.date);
    const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const monthLabel = d.toLocaleDateString('en-IN', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });

    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, {
        monthKey,
        month: monthLabel,
        income: 0,
        expense: 0,
        surplus: 0,
        count: 0,
      });
    }
    const bucket = monthMap.get(monthKey);
    const amount = Number(tx.amount) || 0;
    bucket.count += 1;

    if (tx.type === 'income') {
      totalIncome += amount;
      bucket.income += amount;
    } else {
      totalExpense += amount;
      bucket.expense += amount;
      const cat = tx.category || 'misc';
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + amount);
    }
    bucket.surplus = bucket.income - bucket.expense;

    if (tx.provenance === 'demo') {
      demoCount += 1;
    } else {
      selfReportedCount += 1;
    }
  }

  const monthlySeries = Array.from(monthMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => ({
      ...m,
      income: roundDisplay(m.income),
      expense: roundDisplay(m.expense),
      surplus: roundDisplay(m.surplus),
    }));

  const recent6Months = monthlySeries.slice(-6);
  const latestMonth = recent6Months[recent6Months.length - 1] || {
    month: 'Current',
    income: 0,
    expense: 0,
    surplus: 0,
    count: 0,
  };

  // Cash-flow variability across recorded months
  const surpluses = recent6Months.map((m) => m.surplus);
  const incomes = recent6Months.map((m) => m.income);
  const avgMonthlyIncome =
    incomes.length > 0 ? incomes.reduce((a, b) => a + b, 0) / incomes.length : 0;
  const avgMonthlyExpense =
    recent6Months.length > 0
      ? recent6Months.reduce((a, b) => a + b.expense, 0) / recent6Months.length
      : 0;
  const avgMonthlySurplus = avgMonthlyIncome - avgMonthlyExpense;

  let incomeVariabilityLabel = 'Insufficient history';
  let coefficientOfVariation = null;
  if (incomes.length >= 2 && avgMonthlyIncome > 0) {
    const variance =
      incomes.reduce((acc, val) => acc + Math.pow(val - avgMonthlyIncome, 2), 0) / incomes.length;
    const stdDev = Math.sqrt(variance);
    coefficientOfVariation = round2((stdDev / avgMonthlyIncome) * 100);
    if (coefficientOfVariation < 12) {
      incomeVariabilityLabel = 'Low variability (steady)';
    } else if (coefficientOfVariation < 25) {
      incomeVariabilityLabel = 'Moderate variability';
    } else {
      incomeVariabilityLabel = 'High variability (seasonal or fluctuating)';
    }
  }

  const activeMonthsCount = recent6Months.filter((m) => m.count > 0).length;
  const recordCompletenessPercent = Math.min(
    100,
    Math.round((activeMonthsCount / 6) * 70 + Math.min(sorted.length, 24) * 1.25)
  );

  const expenseByCategory = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: roundDisplay(amount),
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totals: {
      totalIncome: roundDisplay(totalIncome),
      totalExpense: roundDisplay(totalExpense),
      totalSurplus: roundDisplay(totalIncome - totalExpense),
      transactionCount: sorted.length,
    },
    currentMonth: latestMonth,
    averages: {
      monthlyIncome: roundDisplay(avgMonthlyIncome),
      monthlyExpense: roundDisplay(avgMonthlyExpense),
      monthlySurplus: roundDisplay(avgMonthlySurplus),
    },
    variability: {
      label: incomeVariabilityLabel,
      coefficientOfVariationPercent: coefficientOfVariation,
      minMonthlySurplus: surpluses.length ? Math.min(...surpluses) : 0,
      maxMonthlySurplus: surpluses.length ? Math.max(...surpluses) : 0,
    },
    consistency: {
      activeMonthsInLast6: activeMonthsCount,
      recordCompletenessIndicator: recordCompletenessPercent,
      completenessExplanation:
        'Internal record-completeness indicator reflects how many recent months have logged entries; it is NOT a credit score or lender rating.',
    },
    provenance: {
      selfReportedCount,
      demoCount,
      summary:
        demoCount > 0 && selfReportedCount > 0
          ? 'Mixed (Self-reported + Sample/Demo entries)'
          : demoCount > 0
          ? 'Sample/Demo data (Fictional)'
          : 'Self-reported entries',
    },
    monthlySeries: recent6Months,
    expenseByCategory,
  };
}

/**
 * Deterministic Business Digital Twin simulation across Optimistic, Expected, and Conservative cases.
 * All arithmetic is computed deterministically here — never delegated to an LLM.
 */
export function calculateBusinessTwinSimulation({
  currentMonthlyRevenue,
  variableExpenses,
  fixedExpenses,
  extraInvestment = 0,
  additionalMonthlyCosts = 0,
  expectedSalesChangePercent = 20,
  forecastMonths = 6,
  optimisticDeltaPercent = 15,
  conservativeDeltaPercent = -15,
}) {
  const baseRevenue = Number(currentMonthlyRevenue);
  const baseVarExp = Number(variableExpenses);
  const baseFixedExp = Number(fixedExpenses);
  const investment = Number(extraInvestment);
  const addMonthly = Number(additionalMonthlyCosts);
  const expectedChange = Number(expectedSalesChangePercent);
  const months = Math.trunc(Number(forecastMonths));
  const optDelta = Number(optimisticDeltaPercent);
  const conDelta = Number(conservativeDeltaPercent);

  if (
    [baseRevenue, baseVarExp, baseFixedExp, investment, addMonthly].some(
      (v) => !Number.isFinite(v) || v < 0
    )
  ) {
    throw new Error('Revenue, expenses, and investment values must be non-negative numbers.');
  }
  if (!Number.isFinite(months) || months < 1 || months > 36) {
    throw new Error('Forecast duration must be between 1 and 36 months.');
  }
  if (!Number.isFinite(expectedChange) || expectedChange < -80 || expectedChange > 300) {
    throw new Error('Expected sales change must be between -80% and +300%.');
  }

  const variableRatio = baseRevenue > 0 ? baseVarExp / baseRevenue : 0;

  function buildTwinScenario(key, label, salesPct) {
    const projectedRevenue = Math.max(0, baseRevenue * (1 + salesPct / 100));
    const projectedVariable = projectedRevenue * variableRatio;
    const projectedFixedAndAdd = baseFixedExp + addMonthly;
    const projectedExpenses = projectedVariable + projectedFixedAndAdd;
    const monthlyNetCashFlow = projectedRevenue - projectedExpenses;
    const baselineNetCashFlow = baseRevenue - (baseVarExp + baseFixedExp);
    const incrementalMonthlyCashFlow = monthlyNetCashFlow - baselineNetCashFlow;

    let cumulativeOperating = 0;
    let cumulativeIncremental = 0;
    let cumulativeAfterInvestment = -investment;
    let breakEvenMonth = investment === 0 ? 0 : null;
    const monthlySeries = [];

    for (let m = 1; m <= months; m += 1) {
      cumulativeOperating += monthlyNetCashFlow;
      cumulativeIncremental += incrementalMonthlyCashFlow;
      cumulativeAfterInvestment += monthlyNetCashFlow;

      // Investment recovery based on cumulative incremental gain vs baseline (or total net cash flow if baseline <= 0)
      const recoveryMetric =
        baselineNetCashFlow > 0 ? cumulativeIncremental : cumulativeOperating;
      if (breakEvenMonth === null && investment > 0 && recoveryMetric >= investment) {
        breakEvenMonth = m;
      }

      monthlySeries.push({
        month: m,
        monthLabel: `Month ${m}`,
        projectedRevenue: roundDisplay(projectedRevenue),
        projectedExpenses: roundDisplay(projectedExpenses),
        projectedNetCashFlow: roundDisplay(monthlyNetCashFlow),
        cumulativeCashFlow: roundDisplay(cumulativeOperating),
        cumulativeAfterInvestment: roundDisplay(cumulativeAfterInvestment),
      });
    }

    const totalNetCashFlow = roundDisplay(cumulativeOperating);
    const finalAfterInvestment = roundDisplay(cumulativeAfterInvestment);
    const recoveryTotal =
      baselineNetCashFlow > 0 ? cumulativeIncremental : cumulativeOperating;
    const investmentRecovered = investment === 0 ? true : recoveryTotal >= investment;

    const estimatedExactBreakEvenMonths =
      investment === 0
        ? 0
        : (baselineNetCashFlow > 0 ? incrementalMonthlyCashFlow : monthlyNetCashFlow) > 0
        ? round2(
            investment /
              (baselineNetCashFlow > 0 ? incrementalMonthlyCashFlow : monthlyNetCashFlow)
          )
        : null;

    return {
      key,
      label,
      salesChangePercent: round2(salesPct),
      projectedMonthlyRevenue: roundDisplay(projectedRevenue),
      projectedMonthlyExpenses: roundDisplay(projectedExpenses),
      projectedMonthlyNetCashFlow: roundDisplay(monthlyNetCashFlow),
      incrementalMonthlyCashFlow: roundDisplay(incrementalMonthlyCashFlow),
      totalCumulativeCashFlow: totalNetCashFlow,
      cumulativeAfterInvestment: finalAfterInvestment,
      investmentRecovered,
      breakEvenMonthInHorizon: breakEvenMonth,
      estimatedBreakEvenMonths: estimatedExactBreakEvenMonths,
      monthlySeries,
    };
  }

  const optimistic = buildTwinScenario(
    'optimistic',
    'Optimistic',
    expectedChange + Math.abs(optDelta)
  );
  const expected = buildTwinScenario('expected', 'Expected', expectedChange);
  const conservative = buildTwinScenario(
    'conservative',
    'Conservative',
    Math.max(-80, expectedChange - Math.abs(conDelta))
  );

  // Merge timeline for multi-line Recharts visualization
  const chartTimeline = Array.from({ length: months }, (_, i) => ({
    monthLabel: `Month ${i + 1}`,
    optimisticCumulative: optimistic.monthlySeries[i].cumulativeAfterInvestment,
    expectedCumulative: expected.monthlySeries[i].cumulativeAfterInvestment,
    conservativeCumulative: conservative.monthlySeries[i].cumulativeAfterInvestment,
    optimisticNet: optimistic.monthlySeries[i].projectedNetCashFlow,
    expectedNet: expected.monthlySeries[i].projectedNetCashFlow,
    conservativeNet: conservative.monthlySeries[i].projectedNetCashFlow,
  }));

  return {
    inputs: {
      currentMonthlyRevenue: roundDisplay(baseRevenue),
      variableExpenses: roundDisplay(baseVarExp),
      fixedExpenses: roundDisplay(baseFixedExp),
      extraInvestment: roundDisplay(investment),
      additionalMonthlyCosts: roundDisplay(addMonthly),
      expectedSalesChangePercent: round2(expectedChange),
      forecastMonths: months,
      optimisticDeltaPercent: round2(Math.abs(optDelta)),
      conservativeDeltaPercent: round2(Math.abs(conDelta)),
    },
    baseline: {
      currentMonthlyNetCashFlow: roundDisplay(baseRevenue - (baseVarExp + baseFixedExp)),
      variableExpenseRatioPercent: round2(variableRatio * 100),
    },
    scenarios: {
      optimistic,
      expected,
      conservative,
    },
    chartTimeline,
    assumptions: [
      `Variable expenses scale proportionally at ${round2(variableRatio * 100)}% of revenue.`,
      `Fixed expenses (${roundDisplay(baseFixedExp).toLocaleString('en-IN')}) plus additional monthly costs (${roundDisplay(addMonthly).toLocaleString('en-IN')}) remain constant each month.`,
      `Investment recovery tracks whether cumulative incremental cash flow (over baseline) covers the ₹${roundDisplay(investment).toLocaleString('en-IN')} upfront investment within ${months} months.`,
      'Educational what-if model only — real demand, material costs, and seasonality may vary.',
    ],
  };
}

/**
 * Flagship Module 3: Financial Decision Twin (Loan + Cash-Flow Decision Simulator).
 * Computes Best-case, Normal-case, and Worst-case outcomes deterministically from user assumptions.
 * Clearly labels all outputs as estimates — never guarantees approval or repayment capacity.
 */
export function calculateLoanDecisionTwin({
  loanAmount,
  interestRate,
  loanDurationMonths,
  currentMonthlyIncome,
  monthlyOperatingExpenses,
  existingCommitments = 0,
  expectedIncomeImpactPercent = 10,
  bestCaseDeltaPercent = 15,
  worstCaseDeltaPercent = 20,
  leanMonthDropPercent = 25,
  leanMonthsCount = 3,
}) {
  const P = Number(loanAmount);
  const rate = Number(interestRate);
  const n = Math.trunc(Number(loanDurationMonths));
  const income = Number(currentMonthlyIncome);
  const opEx = Number(monthlyOperatingExpenses);
  const existing = Number(existingCommitments || 0);
  const baseImpact = Number(expectedIncomeImpactPercent || 0);
  const bestDelta = Math.abs(Number(bestCaseDeltaPercent || 15));
  const worstDelta = Math.abs(Number(worstCaseDeltaPercent || 20));

  if ([income, opEx, existing].some((v) => !Number.isFinite(v) || v < 0)) {
    throw new Error('Monthly income, operating expenses, and existing commitments must be non-negative.');
  }
  if (!Number.isFinite(baseImpact) || baseImpact < -80 || baseImpact > 200) {
    throw new Error('Expected income change must be between -80% and +200%.');
  }

  const emiResult = calculateEMI({
    principal: P,
    annualRate: rate,
    tenureMonths: n,
    processingFee: 0,
  });

  const estimatedEmi = emiResult.monthlyEmi;
  const baselineSurplusBeforeNewEmi = income - opEx - existing;

  function buildDecisionCase(key, label, incomeChangePct) {
    const projectedIncome = Math.max(0, income * (1 + incomeChangePct / 100));
    const cashFlowBeforeEmi = projectedIncome - opEx - existing;
    const estimatedMonthlyCashFlow = cashFlowBeforeEmi - estimatedEmi;

    let affordabilityIndicator = 'Estimated Comfortable Buffer';
    let affordabilityTone = 'emerald';
    if (estimatedMonthlyCashFlow < 0) {
      affordabilityIndicator = 'Negative Cash-Flow Risk';
      affordabilityTone = 'coral';
    } else if (estimatedMonthlyCashFlow < Math.max(2000, estimatedEmi * 0.25)) {
      affordabilityIndicator = 'Tight Cash-Flow Cushion';
      affordabilityTone = 'amber';
    }

    const emiCoverageRatio =
      estimatedEmi > 0 ? round2(cashFlowBeforeEmi / estimatedEmi) : null;

    // 12-month (or full tenure if shorter) projection
    const horizon = Math.min(12, n);
    const series = Array.from({ length: horizon }, (_, idx) => ({
      month: idx + 1,
      monthLabel: `M${idx + 1}`,
      monthlyCashFlow: roundDisplay(estimatedMonthlyCashFlow),
      cumulativeCashFlow: roundDisplay(estimatedMonthlyCashFlow * (idx + 1)),
    }));

    return {
      key,
      label,
      incomeChangePercent: round2(incomeChangePct),
      projectedMonthlyIncome: roundDisplay(projectedIncome),
      monthlyOperatingExpenses: roundDisplay(opEx),
      existingCommitments: roundDisplay(existing),
      estimatedEmi,
      cashFlowBeforeNewEmi: roundDisplay(cashFlowBeforeEmi),
      estimatedMonthlyCashFlow: roundDisplay(estimatedMonthlyCashFlow),
      affordabilityIndicator,
      affordabilityTone,
      emiCoverageRatio,
      series,
    };
  }

  const bestCase = buildDecisionCase('best', 'Best-Case Scenario', baseImpact + bestDelta);
  const normalCase = buildDecisionCase('normal', 'Normal-Case Scenario', baseImpact);
  const worstCase = buildDecisionCase(
    'worst',
    'Worst-Case Scenario',
    Math.max(-80, baseImpact - worstDelta)
  );

  const horizon = Math.min(12, n);
  const chartTimeline = Array.from({ length: horizon }, (_, idx) => ({
    monthLabel: `Month ${idx + 1}`,
    bestCashFlow: bestCase.series[idx].cumulativeCashFlow,
    normalCashFlow: normalCase.series[idx].cumulativeCashFlow,
    worstCashFlow: worstCase.series[idx].cumulativeCashFlow,
  }));

  const leanDrop = Math.max(0, Math.min(70, Number(leanMonthDropPercent ?? 25)));
  const leanMonths = Math.max(0, Math.min(6, Math.trunc(Number(leanMonthsCount ?? 3))));
  const leanMonthlyIncome = Math.max(0, income * (1 - leanDrop / 100));
  const leanMonthlyCashFlow = leanMonthlyIncome - opEx - existing - estimatedEmi;
  const shortfallPerLeanMonth = leanMonthlyCashFlow < 0 ? Math.abs(leanMonthlyCashFlow) : 0;
  const recommendedEmergencyBuffer = roundDisplay(
    shortfallPerLeanMonth * leanMonths + estimatedEmi
  );

  return {
    inputs: {
      loanAmount: roundDisplay(P),
      interestRate: round2(rate),
      loanDurationMonths: n,
      currentMonthlyIncome: roundDisplay(income),
      monthlyOperatingExpenses: roundDisplay(opEx),
      existingCommitments: roundDisplay(existing),
      expectedIncomeImpactPercent: round2(baseImpact),
      bestCaseDeltaPercent: round2(bestDelta),
      worstCaseDeltaPercent: round2(worstDelta),
      leanMonthDropPercent: round2(leanDrop),
      leanMonthsCount: leanMonths,
    },
    loanSummary: {
      estimatedEmi,
      totalRepayment: emiResult.totalScheduledRepayments,
      totalInterest: emiResult.totalInterest,
      baselineSurplusBeforeNewEmi: roundDisplay(baselineSurplusBeforeNewEmi),
      interestModel: emiResult.interestModel,
    },
    seasonalResilience: {
      leanMonthDropPercent: round2(leanDrop),
      leanMonthsCount: leanMonths,
      leanMonthlyIncome: roundDisplay(leanMonthlyIncome),
      leanMonthlyCashFlow: roundDisplay(leanMonthlyCashFlow),
      shortfallPerLeanMonth: roundDisplay(shortfallPerLeanMonth),
      recommendedEmergencyBuffer,
    },
    scenarios: {
      best: bestCase,
      normal: normalCase,
      worst: worstCase,
    },
    chartTimeline,
    assumptions: [
      `Reducing-balance EMI of ₹${estimatedEmi.toLocaleString('en-IN')}/month calculated on ₹${roundDisplay(P).toLocaleString('en-IN')} at ${round2(rate)}% p.a. over ${n} months.`,
      `Operating expenses (₹${roundDisplay(opEx).toLocaleString('en-IN')}) and existing commitments (₹${roundDisplay(existing).toLocaleString('en-IN')}) are held steady across scenarios.`,
      `Best-case assumes +${round2(baseImpact + bestDelta)}% income vs current; Normal assumes ${baseImpact >= 0 ? '+' : ''}${round2(baseImpact)}%; Worst assumes ${Math.max(-80, round2(baseImpact - worstDelta))}%.`,
      'All outputs are estimates based strictly on your assumptions. Vyapaar AI does not guarantee business success, loan approval, or repayment capacity.',
    ],
  };
}
