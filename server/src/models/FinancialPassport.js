import mongoose from 'mongoose';

const financialPassportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reportPeriodLabel: {
      type: String,
      required: true,
    },
    businessSnapshot: {
      businessName: String,
      category: String,
      cityState: String,
      operatingPeriodMonths: Number,
    },
    metrics: {
      totalIncome: Number,
      totalExpense: Number,
      avgMonthlyIncome: Number,
      avgMonthlyExpense: Number,
      avgMonthlySurplus: Number,
      activeMonthsInLast6: Number,
      recordCompletenessIndicator: Number,
      variabilityLabel: String,
      savingsProgressPercent: Number,
    },
    dataProvenance: {
      type: String,
      required: true,
    },
    plainLanguageSummary: {
      type: String,
      required: true,
    },
    disclaimer: {
      type: String,
      default:
        'This is a self-reported business planning report, not an official credit score, bank statement, verification certificate, or loan approval.',
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const FinancialPassport = mongoose.model('FinancialPassport', financialPassportSchema);
