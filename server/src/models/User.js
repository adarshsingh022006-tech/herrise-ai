import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['entrepreneur', 'mentor', 'admin'],
      default: 'entrepreneur',
      index: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn'],
      default: 'en',
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    aiExternalConsent: {
      type: Boolean,
      default: false,
    },
    isDemoAccount: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
