import mongoose from 'mongoose';

const consultationBookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentor',
      required: true,
      index: true,
    },
    availabilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MentorAvailability',
      default: null,
    },
    date: {
      type: String,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    actionItems: {
      type: [String],
      default: [],
    },
    mentorNotes: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
  },
  { timestamps: true }
);

export const ConsultationBooking = mongoose.model(
  'ConsultationBooking',
  consultationBookingSchema
);
