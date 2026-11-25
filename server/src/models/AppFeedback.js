import mongoose from 'mongoose';

const appFeedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    role: {
      type: String,
      default: 'entrepreneur',
    },
    category: {
      type: String,
      enum: ['usability', 'feature_idea', 'translation', 'bug_report', 'general'],
      default: 'general',
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['new', 'reviewed'],
      default: 'new',
    },
  },
  { timestamps: true }
);

export const AppFeedback = mongoose.model('AppFeedback', appFeedbackSchema);
