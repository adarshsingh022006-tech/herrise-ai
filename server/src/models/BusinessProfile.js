import mongoose from 'mongoose';

const businessProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: [
        'tailoring',
        'tiffin_service',
        'beauty_services',
        'homemade_products',
        'local_retail',
        'small_services',
        'other',
      ],
      required: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    operatingPeriodMonths: {
      type: Number,
      min: 0,
      max: 600,
      default: 12,
    },
    approxMonthlySales: {
      type: Number,
      min: 0,
      default: 0,
    },
    approxMonthlyExpenses: {
      type: Number,
      min: 0,
      default: 0,
    },
    financialGoals: {
      type: [String],
      default: [],
    },
    dataProvenance: {
      type: String,
      enum: ['self-reported', 'demo'],
      default: 'self-reported',
    },
  },
  { timestamps: true }
);

export const BusinessProfile = mongoose.model('BusinessProfile', businessProfileSchema);
