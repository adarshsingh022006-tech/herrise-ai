import mongoose from 'mongoose';

const fraudCheckReportSchema = new mongoose.Schema(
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
    riskCategory: {
      type: String,
      enum: ['No obvious warning sign detected', 'Some warning signs', 'Multiple warning signs'],
      required: true,
    },
    triggeredRules: {
      type: [String],
      default: [],
    },
    redactedPreview: {
      type: String,
      maxlength: 280,
      default: '',
    },
  },
  { timestamps: true }
);

export const FraudCheckReport = mongoose.model('FraudCheckReport', fraudCheckReportSchema);
