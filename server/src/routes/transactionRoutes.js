import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { Transaction, TRANSACTION_CATEGORIES } from '../models/Transaction.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { summarizeTransactions } from '../utils/financialMath.js';

const router = express.Router();

const txCreateSchema = z.object({
  date: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid date is required'),
  type: z.enum(['income', 'expense']),
  amount: z.coerce
    .number()
    .positive('Amount must be greater than zero')
    .max(100000000, 'Amount exceeds supported prototype limit'),
  category: z.enum(TRANSACTION_CATEGORIES),
  notes: z.string().trim().max(300).optional().default(''),
});

const txUpdateSchema = txCreateSchema.partial();

async function getUserTransactions(userId, filters = {}) {
  if (isDbConnected()) {
    const query = { userId };
    if (filters.type && ['income', 'expense'].includes(filters.type)) {
      query.type = filters.type;
    }
    if (filters.category && TRANSACTION_CATEGORIES.includes(filters.category)) {
      query.category = filters.category;
    }
    if (filters.startDate || filters.endDate) {
      query.date = {};
      if (filters.startDate) query.date.$gte = new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setUTCHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }
    if (filters.search) {
      query.notes = { $regex: filters.search, $options: 'i' };
    }
    return Transaction.find(query).sort({ date: -1, createdAt: -1 }).lean();
  }

  await demoStore.ensureSeeded();
  return demoStore.transactions
    .filter((tx) => {
      if (String(tx.userId) !== String(userId)) return false;
      if (filters.type && tx.type !== filters.type) return false;
      if (filters.category && tx.category !== filters.category) return false;
      if (filters.startDate && new Date(tx.date) < new Date(filters.startDate)) return false;
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setUTCHours(23, 59, 59, 999);
        if (new Date(tx.date) > end) return false;
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const inNotes = (tx.notes || '').toLowerCase().includes(q);
        const inCat = (tx.category || '').toLowerCase().includes(q);
        if (!inNotes && !inCat) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const transactions = await getUserTransactions(req.user.id, req.query);
    return res.json({ transactions });
  } catch (err) {
    return next(err);
  }
});

router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const transactions = await getUserTransactions(req.user.id);
    const summary = summarizeTransactions(transactions);
    return res.json({ summary });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, validateBody(txCreateSchema), async (req, res, next) => {
  try {
    const payload = {
      userId: req.user.id,
      date: new Date(req.validated.date),
      type: req.validated.type,
      amount: req.validated.amount,
      category: req.validated.category,
      notes: req.validated.notes || '',
      provenance: 'self-reported',
    };

    let transaction;
    if (isDbConnected()) {
      transaction = await Transaction.create(payload);
    } else {
      await demoStore.ensureSeeded();
      transaction = {
        _id: demoStore.genId(),
        ...payload,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      demoStore.transactions.unshift(transaction);
    }

    return res.status(201).json({ transaction });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requireAuth, validateBody(txUpdateSchema), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const updates = { ...req.validated };
    if (updates.date) updates.date = new Date(updates.date);
    updates.provenance = 'self-reported';

    let transaction;
    if (isDbConnected()) {
      transaction = await Transaction.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
    } else {
      await demoStore.ensureSeeded();
      transaction = demoStore.transactions.find(
        (t) => String(t._id) === id && String(t.userId) === userId
      );
      if (transaction) {
        Object.assign(transaction, updates, { updatedAt: new Date() });
      }
    }

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }
    return res.json({ transaction });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (isDbConnected()) {
      const deleted = await Transaction.findOneAndDelete({ _id: id, userId });
      if (!deleted) return res.status(404).json({ error: 'Transaction not found.' });
    } else {
      await demoStore.ensureSeeded();
      const idx = demoStore.transactions.findIndex(
        (t) => String(t._id) === id && String(t.userId) === userId
      );
      if (idx === -1) return res.status(404).json({ error: 'Transaction not found.' });
      demoStore.transactions.splice(idx, 1);
    }

    return res.json({ message: 'Transaction deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
