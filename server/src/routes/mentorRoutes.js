import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { Mentor } from '../models/Mentor.js';
import { MentorAvailability } from '../models/MentorAvailability.js';
import { ConsultationBooking } from '../models/ConsultationBooking.js';
import { User } from '../models/User.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';

const router = express.Router();

const bookingSchema = z.object({
  mentorId: z.string().min(1),
  availabilityId: z.string().min(1),
  topic: z.string().trim().min(3, 'Please provide a consultation topic').max(140),
  notes: z.string().trim().max(600).optional().default(''),
});

const slotCreateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  timeSlot: z.string().trim().min(3).max(60),
});

const mentorNotesSchema = z.object({
  mentorNotes: z.string().trim().max(600).optional().default(''),
  actionItems: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
});

router.get('/mentors', async (req, res, next) => {
  try {
    const { expertise } = req.query;
    let mentors;
    if (isDbConnected()) {
      const query = { isActive: true };
      if (expertise && expertise !== 'all') query.expertise = expertise;
      mentors = await Mentor.find(query).sort({ name: 1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      mentors = demoStore.mentors.filter(
        (m) => m.isActive && (!expertise || expertise === 'all' || m.expertise.includes(expertise))
      );
    }
    return res.json({ mentors });
  } catch (err) {
    return next(err);
  }
});

router.get('/mentors/:id/availability', async (req, res, next) => {
  try {
    const { id } = req.params;
    let slots;
    if (isDbConnected()) {
      slots = await MentorAvailability.find({ mentorId: id }).sort({ date: 1, timeSlot: 1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      slots = demoStore.availabilities
        .filter((s) => String(s.mentorId) === id)
        .sort((a, b) => a.date.localeCompare(b.date));
    }
    return res.json({ slots });
  } catch (err) {
    return next(err);
  }
});

// Mentor-role dashboard: view assigned slots and consultation requests
router.get('/mentors/my/dashboard', requireAuth, requireRole('mentor', 'admin'), async (req, res, next) => {
  try {
    let mentor = null;
    let slots = [];
    let bookings = [];

    if (isDbConnected()) {
      mentor = await Mentor.findOne({ userId: req.user.id }).lean();
      if (mentor) {
        [slots, bookings] = await Promise.all([
          MentorAvailability.find({ mentorId: mentor._id }).sort({ date: 1 }).lean(),
          ConsultationBooking.find({ mentorId: mentor._id })
            .populate('userId', 'name email')
            .sort({ date: 1 })
            .lean(),
        ]);
      }
    } else {
      await demoStore.ensureSeeded();
      mentor = demoStore.mentors.find((m) => String(m.userId) === req.user.id) || null;
      if (mentor) {
        slots = demoStore.availabilities.filter((s) => String(s.mentorId) === String(mentor._id));
        bookings = demoStore.bookings
          .filter((b) => String(b.mentorId) === String(mentor._id))
          .map((b) => {
            const u = demoStore.findUserById(b.userId);
            return { ...b, entrepreneurName: u?.name || 'Entrepreneur' };
          });
      }
    }

    return res.json({ mentor, slots, bookings });
  } catch (err) {
    return next(err);
  }
});

router.post('/mentors/my/slots', requireAuth, requireRole('mentor', 'admin'), validateBody(slotCreateSchema), async (req, res, next) => {
  try {
    const { date, timeSlot } = req.validated;
    let mentor;
    if (isDbConnected()) {
      mentor = await Mentor.findOne({ userId: req.user.id });
      if (!mentor) return res.status(404).json({ error: 'Mentor profile not linked to your account.' });
      const slot = await MentorAvailability.create({
        mentorId: mentor._id,
        date,
        timeSlot,
        isBooked: false,
      });
      return res.status(201).json({ slot });
    } else {
      await demoStore.ensureSeeded();
      mentor = demoStore.mentors.find((m) => String(m.userId) === req.user.id);
      if (!mentor) return res.status(404).json({ error: 'Mentor profile not linked to your account.' });
      const dup = demoStore.availabilities.find(
        (s) => String(s.mentorId) === String(mentor._id) && s.date === date && s.timeSlot === timeSlot
      );
      if (dup) return res.status(409).json({ error: 'This slot already exists.' });
      const slot = {
        _id: demoStore.genId(),
        mentorId: mentor._id,
        date,
        timeSlot,
        isBooked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      demoStore.availabilities.push(slot);
      return res.status(201).json({ slot });
    }
  } catch (err) {
    return next(err);
  }
});

router.post('/consultations', requireAuth, validateBody(bookingSchema), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { mentorId, availabilityId, topic, notes } = req.validated;

    if (isDbConnected()) {
      const slot = await MentorAvailability.findOneAndUpdate(
        { _id: availabilityId, mentorId, isBooked: false },
        { $set: { isBooked: true } },
        { new: true }
      );
      if (!slot) {
        return res.status(409).json({ error: 'Selected time slot is unavailable or already booked.' });
      }
      const booking = await ConsultationBooking.create({
        userId,
        mentorId,
        availabilityId: slot._id,
        date: slot.date,
        timeSlot: slot.timeSlot,
        topic,
        notes,
        status: 'scheduled',
      });
      return res.status(201).json({ booking });
    }

    await demoStore.ensureSeeded();
    const slot = demoStore.availabilities.find(
      (s) => String(s._id) === availabilityId && String(s.mentorId) === mentorId && !s.isBooked
    );
    if (!slot) {
      return res.status(409).json({ error: 'Selected time slot is unavailable or already booked.' });
    }
    slot.isBooked = true;
    const booking = {
      _id: demoStore.genId(),
      userId,
      mentorId,
      availabilityId: slot._id,
      date: slot.date,
      timeSlot: slot.timeSlot,
      topic,
      notes,
      actionItems: [],
      mentorNotes: '',
      status: 'scheduled',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    demoStore.bookings.unshift(booking);
    return res.status(201).json({ booking });
  } catch (err) {
    return next(err);
  }
});

router.get('/consultations/mine', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let bookings;
    if (isDbConnected()) {
      bookings = await ConsultationBooking.find({ userId })
        .populate('mentorId', 'name label expertise cityState languages isFictionalDemo')
        .sort({ createdAt: -1 })
        .lean();
    } else {
      await demoStore.ensureSeeded();
      bookings = demoStore.bookings
        .filter((b) => String(b.userId) === userId)
        .map((b) => {
          const mentor = demoStore.mentors.find((m) => String(m._id) === String(b.mentorId));
          return {
            ...b,
            mentorId: mentor
              ? {
                  _id: mentor._id,
                  name: mentor.name,
                  label: mentor.label,
                  expertise: mentor.expertise,
                  cityState: mentor.cityState,
                  isFictionalDemo: mentor.isFictionalDemo,
                }
              : null,
          };
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
});

router.patch('/consultations/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (isDbConnected()) {
      const booking = await ConsultationBooking.findOne({ _id: id, userId });
      if (!booking) return res.status(404).json({ error: 'Booking not found.' });
      if (booking.status === 'cancelled') {
        return res.status(400).json({ error: 'Booking is already cancelled.' });
      }
      booking.status = 'cancelled';
      await booking.save();
      if (booking.availabilityId) {
        await MentorAvailability.findByIdAndUpdate(booking.availabilityId, {
          $set: { isBooked: false },
        });
      }
      return res.json({ booking });
    }

    await demoStore.ensureSeeded();
    const booking = demoStore.bookings.find(
      (b) => String(b._id) === id && String(b.userId) === userId
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled.' });
    }
    booking.status = 'cancelled';
    const slot = demoStore.availabilities.find(
      (s) => String(s._id) === String(booking.availabilityId)
    );
    if (slot) slot.isBooked = false;
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/consultations/:id/notes',
  requireAuth,
  validateBody(mentorNotesSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const updates = req.validated;

      if (isDbConnected()) {
        const booking = await ConsultationBooking.findById(id);
        if (!booking) return res.status(404).json({ error: 'Consultation not found.' });

        let allowed = String(booking.userId) === req.user.id || req.user.role === 'admin';
        if (!allowed && req.user.role === 'mentor') {
          const mentor = await Mentor.findOne({ userId: req.user.id }).lean();
          if (mentor && String(mentor._id) === String(booking.mentorId)) allowed = true;
        }
        if (!allowed) return res.status(403).json({ error: 'Not authorized to update this consultation.' });

        if (updates.mentorNotes !== undefined) booking.mentorNotes = updates.mentorNotes;
        if (updates.actionItems !== undefined) booking.actionItems = updates.actionItems;
        if (updates.status !== undefined && ['mentor', 'admin'].includes(req.user.role)) {
          booking.status = updates.status;
        }
        await booking.save();
        return res.json({ booking });
      }

      await demoStore.ensureSeeded();
      const booking = demoStore.bookings.find((b) => String(b._id) === id);
      if (!booking) return res.status(404).json({ error: 'Consultation not found.' });

      let allowed = String(booking.userId) === req.user.id || req.user.role === 'admin';
      if (!allowed && req.user.role === 'mentor') {
        const mentor = demoStore.mentors.find((m) => String(m.userId) === req.user.id);
        if (mentor && String(mentor._id) === String(booking.mentorId)) allowed = true;
      }
      if (!allowed) return res.status(403).json({ error: 'Not authorized to update this consultation.' });

      if (updates.mentorNotes !== undefined) booking.mentorNotes = updates.mentorNotes;
      if (updates.actionItems !== undefined) booking.actionItems = updates.actionItems;
      if (updates.status !== undefined && ['mentor', 'admin'].includes(req.user.role)) {
        booking.status = updates.status;
      }
      return res.json({ booking });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
