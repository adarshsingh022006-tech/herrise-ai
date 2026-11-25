import mongoose from 'mongoose';

const mentorAvailabilitySchema = new mongoose.Schema(
  {
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentor',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    timeSlot: {
      type: String,
      required: true, // e.g., "11:00 AM - 11:30 AM"
    },
    isBooked: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

mentorAvailabilitySchema.index({ mentorId: 1, date: 1, timeSlot: 1 }, { unique: true });

export const MentorAvailability = mongoose.model(
  'MentorAvailability',
  mentorAvailabilitySchema
);
