import mongoose from 'mongoose';

const mentorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    label: {
      type: String,
      default: 'Demo Mentor',
    },
    bio: {
      type: String,
      required: true,
      maxlength: 600,
    },
    expertise: {
      type: [String],
      enum: ['budgeting', 'bookkeeping', 'microbusiness_growth', 'financial_education'],
      default: ['budgeting'],
    },
    languages: {
      type: [String],
      default: ['English', 'Hindi'],
    },
    cityState: {
      type: String,
      default: 'Pune, Maharashtra',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFictionalDemo: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Mentor = mongoose.model('Mentor', mentorSchema);
