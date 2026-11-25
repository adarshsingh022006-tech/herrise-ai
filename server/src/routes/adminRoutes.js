import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { FinancialPassport } from '../models/FinancialPassport.js';
import { Mentor } from '../models/Mentor.js';
import { MentorAvailability } from '../models/MentorAvailability.js';
import { ConsultationBooking } from '../models/ConsultationBooking.js';
import { Scheme } from '../models/Scheme.js';
import { EducationalContent } from '../models/EducationalContent.js';
import { AppFeedback } from '../models/AppFeedback.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';

const router = express.Router();

const feedbackCreateSchema = z.object({
  category: z.enum(['usability', 'feature_idea', 'translation', 'bug_report', 'general']).default('general'),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  message: z.string().trim().min(5, 'Please share at least 5 characters').max(500),
});

const mentorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  label: z.string().trim().max(40).default('Demo Mentor'),
  bio: z.string().trim().min(10).max(600),
  expertise: z
    .array(z.enum(['budgeting', 'bookkeeping', 'microbusiness_growth', 'financial_education']))
    .min(1),
  languages: z.array(z.string().trim().min(2)).min(1),
  cityState: z.string().trim().min(2).max(100),
  isActive: z.boolean().optional().default(true),
});

const slotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().trim().min(3).max(60),
});

const schemeSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum(['credit_education', 'skill_training', 'women_enterprise', 'digital_tools', 'demo_sample']),
  intendedBeneficiaries: z.string().trim().min(5).max(300),
  purpose: z.string().trim().min(10).max(600),
  officialReferenceUrl: z.string().url('Must be a valid URL starting with https:// or http://'),
  requiredDocumentsNote: z.string().trim().max(300).optional(),
  howToVerify: z.string().trim().min(5).max(400),
  isDemoSample: z.boolean().optional().default(true),
  lastUpdatedLabel: z.string().trim().max(60).optional().default('2026-11-25 (Demo Sample)'),
});

const contentSchema = z.object({
  title: z.string().trim().min(3).max(140),
  topic: z.enum(['budgeting', 'bookkeeping', 'pricing', 'emi_basics', 'cash_flow', 'savings']),
  summary: z.string().trim().min(10).max(500),
  keyTakeaways: z.array(z.string().trim().min(2).max(200)).optional().default([]),
  language: z.enum(['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn']).optional().default('en'),
  isPublished: z.boolean().optional().default(true),
});

// Authenticated user feedback submission (non-sensitive product feedback)
router.post('/feedback', requireAuth, validateBody(feedbackCreateSchema), async (req, res, next) => {
  try {
    const payload = {
      userId: req.user.id,
      role: req.user.role,
      ...req.validated,
      status: 'new',
    };
    let created;
    if (isDbConnected()) {
      created = await AppFeedback.create(payload);
    } else {
      await demoStore.ensureSeeded();
      created = { _id: demoStore.genId(), ...payload, createdAt: new Date(), updatedAt: new Date() };
      demoStore.feedback.unshift(created);
    }
    return res.status(201).json({ feedback: created });
  } catch (err) {
    return next(err);
  }
});

// All /api/admin/* endpoints strictly require Admin role
router.use('/admin', requireAuth, requireRole('admin'));

router.get('/admin/overview', async (_req, res, next) => {
  try {
    if (isDbConnected()) {
      const [
        totalUsers,
        totalTransactions,
        totalPassports,
        totalBookings,
        totalMentors,
        totalSchemes,
        totalContent,
        feedback,
      ] = await Promise.all([
        User.countDocuments(),
        Transaction.countDocuments(),
        FinancialPassport.countDocuments(),
        ConsultationBooking.countDocuments(),
        Mentor.countDocuments(),
        Scheme.countDocuments(),
        EducationalContent.countDocuments(),
        AppFeedback.find().sort({ createdAt: -1 }).limit(20).lean(),
      ]);

      return res.json({
        stats: {
          totalUsers,
          totalTransactions,
          totalPassports,
          totalBookings,
          totalMentors,
          totalSchemes,
          totalContent,
          feedbackCount: feedback.length,
        },
        feedback,
      });
    }

    await demoStore.ensureSeeded();
    return res.json({
      stats: {
        totalUsers: demoStore.users.length,
        totalTransactions: demoStore.transactions.length,
        totalPassports: demoStore.passports.length,
        totalBookings: demoStore.bookings.length,
        totalMentors: demoStore.mentors.length,
        totalSchemes: demoStore.schemes.length,
        totalContent: demoStore.educationalContent.length,
        feedbackCount: demoStore.feedback.length,
      },
      feedback: demoStore.feedback,
    });
  } catch (err) {
    return next(err);
  }
});

// Admin Mentors CRUD
router.get('/admin/mentors', async (_req, res, next) => {
  try {
    const mentors = isDbConnected()
      ? await Mentor.find().sort({ createdAt: -1 }).lean()
      : (await demoStore.ensureSeeded(), demoStore.mentors);
    return res.json({ mentors });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/mentors', validateBody(mentorSchema), async (req, res, next) => {
  try {
    const payload = { ...req.validated, isFictionalDemo: true };
    let mentor;
    if (isDbConnected()) {
      mentor = await Mentor.create(payload);
    } else {
      await demoStore.ensureSeeded();
      mentor = { _id: demoStore.genId(), userId: null, ...payload, createdAt: new Date(), updatedAt: new Date() };
      demoStore.mentors.unshift(mentor);
    }
    return res.status(201).json({ mentor });
  } catch (err) {
    return next(err);
  }
});

router.delete('/admin/mentors/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await Mentor.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ error: 'Mentor not found.' });
      await MentorAvailability.deleteMany({ mentorId: id });
    } else {
      const idx = demoStore.mentors.findIndex((m) => String(m._id) === id);
      if (idx === -1) return res.status(404).json({ error: 'Mentor not found.' });
      demoStore.mentors.splice(idx, 1);
      demoStore.availabilities = demoStore.availabilities.filter((s) => String(s.mentorId) !== id);
    }
    return res.json({ message: 'Mentor removed.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/mentors/:id/slots', validateBody(slotSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, timeSlot } = req.validated;
    if (isDbConnected()) {
      const slot = await MentorAvailability.create({ mentorId: id, date, timeSlot, isBooked: false });
      return res.status(201).json({ slot });
    }
    await demoStore.ensureSeeded();
    const slot = {
      _id: demoStore.genId(),
      mentorId: id,
      date,
      timeSlot,
      isBooked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    demoStore.availabilities.push(slot);
    return res.status(201).json({ slot });
  } catch (err) {
    return next(err);
  }
});

// Admin Schemes CRUD
router.post('/admin/schemes', validateBody(schemeSchema), async (req, res, next) => {
  try {
    let scheme;
    if (isDbConnected()) {
      scheme = await Scheme.create(req.validated);
    } else {
      await demoStore.ensureSeeded();
      scheme = { _id: demoStore.genId(), ...req.validated, createdAt: new Date(), updatedAt: new Date() };
      demoStore.schemes.unshift(scheme);
    }
    return res.status(201).json({ scheme });
  } catch (err) {
    return next(err);
  }
});

router.delete('/admin/schemes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await Scheme.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ error: 'Scheme not found.' });
    } else {
      const idx = demoStore.schemes.findIndex((s) => String(s._id) === id);
      if (idx === -1) return res.status(404).json({ error: 'Scheme not found.' });
      demoStore.schemes.splice(idx, 1);
    }
    return res.json({ message: 'Scheme removed.' });
  } catch (err) {
    return next(err);
  }
});

// Admin Educational Content CRUD
router.get('/admin/content', async (_req, res, next) => {
  try {
    const content = isDbConnected()
      ? await EducationalContent.find().sort({ createdAt: -1 }).lean()
      : (await demoStore.ensureSeeded(), demoStore.educationalContent);
    return res.json({ content });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/content', validateBody(contentSchema), async (req, res, next) => {
  try {
    let item;
    if (isDbConnected()) {
      item = await EducationalContent.create(req.validated);
    } else {
      await demoStore.ensureSeeded();
      item = { _id: demoStore.genId(), ...req.validated, createdAt: new Date(), updatedAt: new Date() };
      demoStore.educationalContent.unshift(item);
    }
    return res.status(201).json({ item });
  } catch (err) {
    return next(err);
  }
});

router.delete('/admin/content/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (isDbConnected()) {
      const deleted = await EducationalContent.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ error: 'Content item not found.' });
    } else {
      const idx = demoStore.educationalContent.findIndex((c) => String(c._id) === id);
      if (idx === -1) return res.status(404).json({ error: 'Content item not found.' });
      demoStore.educationalContent.splice(idx, 1);
    }
    return res.json({ message: 'Educational content deleted.' });
  } catch (err) {
    return next(err);
  }
});

router.patch('/admin/feedback/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (isDbConnected()) {
      const updated = await AppFeedback.findByIdAndUpdate(
        id,
        { $set: { status: 'reviewed' } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'Feedback not found.' });
      return res.json({ feedback: updated });
    }
    const item = demoStore.feedback.find((f) => String(f._id) === id);
    if (!item) return res.status(404).json({ error: 'Feedback not found.' });
    item.status = 'reviewed';
    return res.json({ feedback: item });
  } catch (err) {
    return next(err);
  }
});

export default router;
