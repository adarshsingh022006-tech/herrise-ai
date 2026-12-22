import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, enum: ['lead', 'treasurer', 'member'], default: 'member' },
    businessType: { type: String, trim: true, maxlength: 80, default: 'Micro-business' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

const contributionSchema = new mongoose.Schema(
  {
    memberId: { type: String, required: true },
    memberName: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    date: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: false }
);

const repaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 1 },
    date: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: false }
);

const loanRequestSchema = new mongoose.Schema(
  {
    memberId: { type: String, required: true },
    memberName: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    purpose: { type: String, required: true, trim: true, maxlength: 160 },
    interestRate: { type: Number, default: 12, min: 0, max: 50 },
    tenureMonths: { type: Number, default: 6, min: 1, max: 60 },
    status: {
      type: String,
      enum: ['requested', 'approved_demo', 'repaid'],
      default: 'approved_demo',
    },
    amountRepaid: { type: Number, default: 0, min: 0 },
    requestedAt: { type: Date, default: Date.now },
    repayments: { type: [repaymentSchema], default: [] },
  },
  { timestamps: false }
);

const communityGroupSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    meetingFrequency: {
      type: String,
      enum: ['weekly', 'biweekly', 'monthly'],
      default: 'monthly',
    },
    monthlyContributionAmount: { type: Number, default: 1000, min: 50 },
    isDemoData: { type: Boolean, default: false },
    members: { type: [memberSchema], default: [] },
    contributions: { type: [contributionSchema], default: [] },
    loanRequests: { type: [loanRequestSchema], default: [] },
  },
  { timestamps: true }
);

export const CommunityGroup = mongoose.model('CommunityGroup', communityGroupSchema);
