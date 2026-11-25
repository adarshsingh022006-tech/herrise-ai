import mongoose from 'mongoose';

export const TRANSACTION_CATEGORIES = [
  'sales',
  'stock_materials',
  'rent',
  'utilities',
  'transportation',
  'marketing',
  'salaries',
  'misc',
];

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Amount must be greater than zero'],
    },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    provenance: {
      type: String,
      enum: ['self-reported', 'demo'],
      default: 'self-reported',
    },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
