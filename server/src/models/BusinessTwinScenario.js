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
    currentMonthlyRevenue: { type: Number, required: true, min: 0 },
    variableExpenses: { type: Number, required: true, min: 0 },
    fixedExpenses: { type: Number, required: true, min: 0 },
    extraInvestment: { type: Number, default: 0, min: 0 },
    additionalMonthlyCosts: { type: Number, default: 0, min: 0 },
    expectedSalesChangePercent: { type: Number, required: true },
    forecastMonths: { type: Number, required: true, min: 1, max: 36 },
    optimisticDeltaPercent: { type: Number, default: 15 },
    conservativeDeltaPercent: { type: Number, default: 15 },
    expectedMonthlyNetCashFlow: { type: Number, required: true },
    conservativeRecovered: { type: Boolean, required: true },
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
