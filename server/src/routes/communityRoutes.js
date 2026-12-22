import express from 'express';
import { z } from 'zod';
import { isDbConnected } from '../config/db.js';
import { CommunityGroup } from '../models/CommunityGroup.js';
import { demoStore } from '../services/demoStore.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';

const router = express.Router();

const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name is required').max(120),
  description: z.string().trim().max(400).optional().default(''),
  meetingFrequency: z.enum(['weekly', 'biweekly', 'monthly']).default('monthly'),
  monthlyContributionAmount: z.coerce.number().min(50).max(1000000).default(1000),
});

const addMemberSchema = z.object({
  name: z.string().trim().min(2, 'Member name is required').max(80),
  role: z.enum(['lead', 'treasurer', 'member']).default('member'),
  businessType: z.string().trim().max(80).optional().default('Small business'),
});

const contributionSchema = z.object({
  memberId: z.string().min(1),
  amount: z.coerce.number().positive('Contribution amount must be positive').max(10000000),
  date: z.string().optional(),
  notes: z.string().trim().max(200).optional().default(''),
});

const loanRequestSchema = z.object({
  memberId: z.string().min(1),
  amount: z.coerce.number().positive('Loan amount must be positive').max(10000000),
  purpose: z.string().trim().min(3, 'Please provide a purpose').max(160),
  interestRate: z.coerce.number().min(0).max(50).default(12),
  tenureMonths: z.coerce.number().int().min(1).max(60).default(6),
});

const repaySchema = z.object({
  amount: z.coerce.number().positive('Repayment amount must be positive').max(10000000),
  date: z.string().optional(),
  notes: z.string().trim().max(200).optional().default(''),
});

function summarizeGroup(group) {
  const totalContributions = (group.contributions || []).reduce(
    (sum, c) => sum + (Number(c.amount) || 0),
    0
  );
  const totalLoansIssued = (group.loanRequests || []).reduce(
    (sum, l) => sum + (Number(l.amount) || 0),
    0
  );
  const totalRepaid = (group.loanRequests || []).reduce(
    (sum, l) => sum + (Number(l.amountRepaid) || 0),
    0
  );
  const outstandingLoans = Math.max(0, totalLoansIssued - totalRepaid);
  const availablePoolEstimate = totalContributions - outstandingLoans;

  return {
    ...group,
    summary: {
      memberCount: (group.members || []).length,
      totalContributions,
      totalLoansIssued,
      totalRepaid,
      outstandingLoans,
      availablePoolEstimate,
    },
  };
}

async function findOwnedGroup(groupId, userId) {
  if (isDbConnected()) {
    return CommunityGroup.findOne({ _id: groupId, userId });
  }
  await demoStore.ensureSeeded();
  return (
    (demoStore.communityGroups || []).find(
      (g) => String(g._id) === groupId && String(g.userId) === userId
    ) || null
  );
}

router.get('/groups', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    let groups;
    if (isDbConnected()) {
      groups = await CommunityGroup.find({ userId }).sort({ createdAt: -1 }).lean();
    } else {
      await demoStore.ensureSeeded();
      groups = (demoStore.communityGroups || []).filter(
        (g) => String(g.userId) === userId
      );
    }

    return res.json({
      groups: groups.map(summarizeGroup),
      notice:
        'Educational Samuh record-keeping prototype only. HerRise AI does not process real-money transfers or regulated lending.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/groups', requireAuth, validateBody(createGroupSchema), async (req, res, next) => {
  try {
    const payload = {
      userId: req.user.id,
      ...req.validated,
      isDemoData: Boolean(req.user.isDemoAccount),
      members: [
        {
          _id: demoStore.genId(),
          name: req.user.name || 'Group Lead',
          role: 'lead',
          businessType: 'Coordinator',
          status: 'active',
          joinedAt: new Date(),
        },
      ],
      contributions: [],
      loanRequests: [],
    };

    let group;
    if (isDbConnected()) {
      group = (await CommunityGroup.create(payload)).toObject();
    } else {
      await demoStore.ensureSeeded();
      if (!demoStore.communityGroups) demoStore.communityGroups = [];
      group = {
        _id: demoStore.genId(),
        ...payload,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      demoStore.communityGroups.unshift(group);
    }

    return res.status(201).json({ group: summarizeGroup(group) });
  } catch (err) {
    return next(err);
  }
});

router.post('/groups/:id/members', requireAuth, validateBody(addMemberSchema), async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) return res.status(404).json({ error: 'Savings group not found.' });

    const newMember = {
      _id: demoStore.genId(),
      ...req.validated,
      status: 'active',
      joinedAt: new Date(),
    };
    group.members.push(newMember);

    if (isDbConnected()) {
      await group.save();
      return res.status(201).json({ group: summarizeGroup(group.toObject()) });
    }
    group.updatedAt = new Date();
    return res.status(201).json({ group: summarizeGroup(group) });
  } catch (err) {
    return next(err);
  }
});

router.post('/groups/:id/contributions', requireAuth, validateBody(contributionSchema), async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) return res.status(404).json({ error: 'Savings group not found.' });

    const member = group.members.find((m) => String(m._id) === req.validated.memberId);
    if (!member) return res.status(404).json({ error: 'Member not found in this group.' });

    group.contributions.unshift({
      _id: demoStore.genId(),
      memberId: String(member._id),
      memberName: member.name,
      amount: req.validated.amount,
      date: req.validated.date ? new Date(req.validated.date) : new Date(),
      notes: req.validated.notes || '',
    });

    if (isDbConnected()) {
      await group.save();
      return res.status(201).json({ group: summarizeGroup(group.toObject()) });
    }
    group.updatedAt = new Date();
    return res.status(201).json({ group: summarizeGroup(group) });
  } catch (err) {
    return next(err);
  }
});

router.post('/groups/:id/loans', requireAuth, validateBody(loanRequestSchema), async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) return res.status(404).json({ error: 'Savings group not found.' });

    const member = group.members.find((m) => String(m._id) === req.validated.memberId);
    if (!member) return res.status(404).json({ error: 'Member not found in this group.' });

    group.loanRequests.unshift({
      _id: demoStore.genId(),
      memberId: String(member._id),
      memberName: member.name,
      amount: req.validated.amount,
      purpose: req.validated.purpose,
      interestRate: req.validated.interestRate,
      tenureMonths: req.validated.tenureMonths,
      status: 'approved_demo',
      amountRepaid: 0,
      requestedAt: new Date(),
      repayments: [],
    });

    if (isDbConnected()) {
      await group.save();
      return res.status(201).json({ group: summarizeGroup(group.toObject()) });
    }
    group.updatedAt = new Date();
    return res.status(201).json({ group: summarizeGroup(group) });
  } catch (err) {
    return next(err);
  }
});

router.post('/groups/:id/loans/:loanId/repay', requireAuth, validateBody(repaySchema), async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) return res.status(404).json({ error: 'Savings group not found.' });

    const loan = group.loanRequests.find((l) => String(l._id) === req.params.loanId);
    if (!loan) return res.status(404).json({ error: 'Loan record not found in this group.' });

    loan.repayments.unshift({
      _id: demoStore.genId(),
      amount: req.validated.amount,
      date: req.validated.date ? new Date(req.validated.date) : new Date(),
      notes: req.validated.notes || '',
    });
    loan.amountRepaid = Math.min(loan.amount, (loan.amountRepaid || 0) + req.validated.amount);
    if (loan.amountRepaid >= loan.amount) {
      loan.status = 'repaid';
    }

    if (isDbConnected()) {
      await group.save();
      return res.json({ group: summarizeGroup(group.toObject()) });
    }
    group.updatedAt = new Date();
    return res.json({ group: summarizeGroup(group) });
  } catch (err) {
    return next(err);
  }
});

router.delete('/groups/:id', requireAuth, async (req, res, next) => {
  try {
    if (isDbConnected()) {
      const deleted = await CommunityGroup.findOneAndDelete({
        _id: req.params.id,
        userId: req.user.id,
      });
      if (!deleted) return res.status(404).json({ error: 'Savings group not found.' });
    } else {
      await demoStore.ensureSeeded();
      const idx = (demoStore.communityGroups || []).findIndex(
        (g) => String(g._id) === req.params.id && String(g.userId) === req.user.id
      );
      if (idx === -1) return res.status(404).json({ error: 'Savings group not found.' });
      demoStore.communityGroups.splice(idx, 1);
    }
    return res.json({ message: 'Savings group deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
