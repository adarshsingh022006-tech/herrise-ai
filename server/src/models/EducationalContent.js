import mongoose from 'mongoose';

const educationalContentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    topic: {
      type: String,
      enum: ['budgeting', 'bookkeeping', 'pricing', 'emi_basics', 'cash_flow', 'savings'],
      required: true,
      index: true,
    },
    summary: {
      type: String,
      required: true,
      maxlength: 500,
    },
    keyTakeaways: {
      type: [String],
      default: [],
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn'],
      default: 'en',
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const EducationalContent = mongoose.model(
  'EducationalContent',
  educationalContentSchema
);
