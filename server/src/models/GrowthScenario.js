import mongoose from 'mongoose';

const growthScenarioSchema = new mongoose.Schema(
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
      maxlength: 120,
    },
    currentSalesVolume: { type: Number, required: true, min: 0 },
    averageSaleValue: { type: Number, required: true, min: 0 },
    operatingCosts: { type: Number, required: true, min: 0 },
    expansionCost: { type: Number, default: 0, min: 0 },
    salesChangePercent: { type: Number, required: true },
    expenseChangePercent: { type: Number, required: true },
    seasonalFluctuationPercent: { type: Number, default: 10, min: 0 },
    projectedMonthlySurplusBase: { type: Number, required: true },
    breakEvenMonthsBase: { type: Number, default: null },
    provenance: {
      type: String,
      enum: ['self-reported', 'demo'],
      default: 'self-reported',
    },
  },
  { timestamps: true }
);

export const GrowthScenario = mongoose.model('GrowthScenario', growthScenarioSchema);
