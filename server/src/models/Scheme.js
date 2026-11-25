import mongoose from 'mongoose';

const schemeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    category: {
      type: String,
      enum: ['credit_education', 'skill_training', 'women_enterprise', 'digital_tools', 'demo_sample'],
      default: 'demo_sample',
      index: true,
    },
    intendedBeneficiaries: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      required: true,
    },
    officialReferenceUrl: {
      type: String,
      required: true,
    },
    requiredDocumentsNote: {
      type: String,
      default: 'Verify exact document checklist directly on the official government portal.',
    },
    howToVerify: {
      type: String,
      required: true,
    },
    isDemoSample: {
      type: Boolean,
      default: true,
    },
    lastUpdatedLabel: {
      type: String,
      default: '2026-11-25',
    },
  },
  { timestamps: true }
);

export const Scheme = mongoose.model('Scheme', schemeSchema);
