import mongoose from 'mongoose';

const businessTwinScenarioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    scenarioType: {
      type: String,
      enum: ['loan_decision', 'equipment_investment'],
      default: 'equipment_investment',
    },
    // Loan Decision Twin fields
    loanAmount: { type: Number, min: 0 },
    interestRate: { type: Number, min: 0 },
    loanDurationMonths: { type: Number, min: 1 },
    currentMonthlyIncome: { type: Number, min: 0 },
    monthlyOperatingExpenses: { type: Number, min: 0 },
    existingCommitments: { type: Number, default: 0, min: 0 },
    expectedIncomeImpactPercent: { type: Number, default: 10 },
    estimatedEmi: { type: Number },
    normalMonthlyCashFlow: { type: Number },
    worstMonthlyCashFlow: { type: Number },
    // Equipment / Investment Twin fields (preserved for backwards compatibility)
    currentMonthlyRevenue: { type: Number, min: 0, default: 0 },
    variableExpenses: { type: Number, min: 0, default: 0 },
    fixedExpenses: { type: Number, min: 0, default: 0 },
    extraInvestment: { type: Number, default: 0, min: 0 },
    additionalMonthlyCosts: { type: Number, default: 0, min: 0 },
    expectedSalesChangePercent: { type: Number, default: 20 },
    forecastMonths: { type: Number, default: 6, min: 1, max: 36 },
    optimisticDeltaPercent: { type: Number, default: 15 },
    conservativeDeltaPercent: { type: Number, default: 15 },
    expectedMonthlyNetCashFlow: { type: Number, default: 0 },
    conservativeRecovered: { type: Boolean, default: false },
    expectedBreakEvenMonths: { type: Number, default: null },
    provenance: {
      type: String,
      enum: ['self-reported', 'demo'],
      default: 'self-reported',
    },
  },
  { timestamps: true }
);

export const BusinessTwinScenario = mongoose.model(
  'BusinessTwinScenario',
  businessTwinScenarioSchema
);
