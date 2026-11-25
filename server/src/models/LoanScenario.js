import mongoose from 'mongoose';

const loanScenarioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    principal: {
      type: Number,
      required: true,
      min: 100,
    },
    annualRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    tenureMonths: {
      type: Number,
      required: true,
      min: 1,
      max: 360,
    },
    processingFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    monthlyEmi: {
      type: Number,
      required: true,
    },
    totalInterest: {
      type: Number,
      required: true,
    },
    totalScheduledRepayments: {
      type: Number,
      required: true,
    },
    totalAmountWithFee: {
      type: Number,
      required: true,
    },
    provenance: {
      type: String,
      enum: ['self-reported', 'demo'],
      default: 'self-reported',
    },
  },
  { timestamps: true }
);

export const LoanScenario = mongoose.model('LoanScenario', loanScenarioSchema);
