import express from 'express';
import { isDbConnected } from '../config/db.js';
import { Scheme } from '../models/Scheme.js';
import { EducationalContent } from '../models/EducationalContent.js';
import { demoStore } from '../services/demoStore.js';

const router = express.Router();

router.get('/schemes', async (req, res, next) => {
  try {
    const { category, search } = req.query;
    let schemes;
    if (isDbConnected()) {
      const query = {};
      if (category && category !== 'all') query.category = category;
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { purpose: { $regex: search, $options: 'i' } },
          { intendedBeneficiaries: { $regex: search, $options: 'i' } },
        ];
      }
      schemes = await Scheme.find(query).sort({ createdAt: -1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      schemes = demoStore.schemes.filter((s) => {
        if (category && category !== 'all' && s.category !== category) return false;
        if (search) {
          const q = search.toLowerCase();
          return (
            s.title.toLowerCase().includes(q) ||
            s.purpose.toLowerCase().includes(q) ||
            s.intendedBeneficiaries.toLowerCase().includes(q)
          );
        }
        return true;
      });
    }
    return res.json({ schemes });
  } catch (err) {
    return next(err);
  }
});

router.get('/educational-content', async (req, res, next) => {
  try {
    const { topic } = req.query;
    let items;
    if (isDbConnected()) {
      const query = { isPublished: true };
      if (topic && topic !== 'all') query.topic = topic;
      items = await EducationalContent.find(query).sort({ createdAt: -1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      items = demoStore.educationalContent.filter(
        (item) => item.isPublished && (!topic || topic === 'all' || item.topic === topic)
      );
    }
    return res.json({ content: items });
  } catch (err) {
    return next(err);
  }
});

export default router;
