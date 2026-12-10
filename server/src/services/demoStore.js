import crypto from 'node:crypto';
import { buildSeedDataset } from '../data/seedFixture.js';
import {
  calculateBusinessTwinSimulation,
  calculateEMI,
  calculateGrowthSimulation,
} from '../utils/financialMath.js';

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

function deterministicId(seedKey) {
  return crypto.createHash('sha256').update(`herrise:${seedKey}`).digest('hex').slice(0, 24);
}

class DemoStore {
  constructor() {
    this.initialized = false;
    this.initPromise = null;
    this.users = [];
    this.profiles = [];
    this.transactions = [];
    this.savingsGoals = [];
    this.passports = [];
    this.loanScenarios = [];
    this.growthScenarios = [];
    this.businessTwinScenarios = [];
    this.fraudReports = [];
    this.aiConversations = [];
    this.mentors = [];
    this.availabilities = [];
    this.bookings = [];
    this.schemes = [];
    this.educationalContent = [];
    this.feedback = [];
  }

  async ensureSeeded() {
    if (this.initialized) return;
    if (!this.initPromise) {
      this.initPromise = this._seedInternal();
    }
    await this.initPromise;
  }

  async _seedInternal() {
    if (this.initialized) return;
    const data = await buildSeedDataset();
    const userIdByKey = {};

    this.users = data.users.map((u) => {
      const id = deterministicId(`user:${u.key}`);
      userIdByKey[u.key] = id;
      return {
        _id: id,
        name: u.name,
        email: u.email,
        passwordHash: u.passwordHash,
        role: u.role,
        preferredLanguage: u.preferredLanguage,
        onboardingCompleted: u.onboardingCompleted,
        aiExternalConsent: u.aiExternalConsent,
        isDemoAccount: u.isDemoAccount,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    const ashaId = userIdByKey.asha;
    this.profiles = [
      {
        _id: deterministicId('profile:asha'),
        userId: ashaId,
        ...data.ashaProfile,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    this.transactions = data.ashaTransactions.map((tx, idx) => ({
      _id: deterministicId(`tx:asha:${idx}`),
      userId: ashaId,
      ...tx,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.savingsGoals = data.ashaSavingsGoals.map((g, idx) => ({
      _id: deterministicId(`goal:asha:${idx}`),
      userId: ashaId,
      ...g,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.loanScenarios = data.ashaLoanScenarios.map((ls, idx) => {
      const calc = calculateEMI(ls);
      return {
        _id: deterministicId(`loan:asha:${idx}`),
        userId: ashaId,
        ...ls,
        monthlyEmi: calc.monthlyEmi,
        totalInterest: calc.totalInterest,
        totalScheduledRepayments: calc.totalScheduledRepayments,
        totalAmountWithFee: calc.totalAmountWithFee,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    this.growthScenarios = data.ashaGrowthScenarios.map((gs, idx) => {
      const calc = calculateGrowthSimulation(gs);
      return {
        _id: deterministicId(`growth:asha:${idx}`),
        userId: ashaId,
        ...gs,
        projectedMonthlySurplusBase: calc.scenarios.base.projectedMonthlySurplus,
        breakEvenMonthsBase: calc.scenarios.base.breakEvenMonths,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    this.businessTwinScenarios = data.ashaBusinessTwinScenarios.map((ts, idx) => {
      const sim = calculateBusinessTwinSimulation(ts);
      return {
        _id: deterministicId(`twin:asha:${idx}`),
        userId: ashaId,
        ...ts,
        expectedMonthlyNetCashFlow: sim.scenarios.expected.projectedMonthlyNetCashFlow,
        conservativeRecovered: sim.scenarios.conservative.investmentRecovered,
        expectedBreakEvenMonths: sim.scenarios.expected.estimatedBreakEvenMonths,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    const mentorIdByKey = {};
    this.mentors = data.mentors.map((m) => {
      const id = deterministicId(`mentor:${m.key}`);
      mentorIdByKey[m.key] = id;
      return {
        _id: id,
        userId: m.userKey ? userIdByKey[m.userKey] : null,
        name: m.name,
        label: m.label,
        bio: m.bio,
        expertise: m.expertise,
        languages: m.languages,
        cityState: m.cityState,
        isActive: m.isActive,
        isFictionalDemo: m.isFictionalDemo,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    let bookedSlot = null;
    this.availabilities = data.availabilityTemplates.map((slot, idx) => {
      const record = {
        _id: deterministicId(`slot:${slot.mentorKey}:${idx}`),
        mentorId: mentorIdByKey[slot.mentorKey],
        date: slot.date,
        timeSlot: slot.timeSlot,
        isBooked: slot.isBooked,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      if (slot.isBooked && !bookedSlot) bookedSlot = record;
      return record;
    });

    if (bookedSlot) {
      this.bookings = [
        {
          _id: deterministicId('booking:asha:0'),
          userId: ashaId,
          mentorId: bookedSlot.mentorId,
          availabilityId: bookedSlot._id,
          date: bookedSlot.date,
          timeSlot: bookedSlot.timeSlot,
          topic: 'Monthly bookkeeping & kitchen equipment planning (Sample)',
          notes: 'Reviewing 6-month tiffin surplus and savings buffer options.',
          actionItems: [
            'Separate daily vegetable purchase slips from household groceries',
            'Re-check 20% revenue dip scenario before committing to equipment EMI',
          ],
          mentorNotes: 'Sample demo session notes for Asha.',
          status: 'scheduled',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
    }

    this.schemes = data.schemes.map((s, idx) => ({
      _id: deterministicId(`scheme:${idx}`),
      ...s,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.educationalContent = data.educationalContent.map((c, idx) => ({
      _id: deterministicId(`content:${idx}`),
      ...c,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.feedback = [
      {
        _id: deterministicId('feedback:0'),
        userId: ashaId,
        role: 'entrepreneur',
        category: 'usability',
        rating: 5,
        message: 'Sample feedback: Marathi and Hindi labels help me track weekly tiffin costs easily.',
        status: 'new',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    this.initialized = true;
  }

  genId() {
    return genId();
  }

  findUserById(id) {
    return this.users.find((u) => String(u._id) === String(id)) || null;
  }

  findUserByEmail(email) {
    return this.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null;
  }

  rehydrateUserFromToken(payload) {
    if (!payload?.sub || !payload?.email) return null;
    const existing = this.findUserById(payload.sub) || this.findUserByEmail(payload.email);
    if (existing) {
      // Keep non-demo serverless state aligned with latest signed cookie claims
      if (!existing.isDemoAccount) {
        existing.name = payload.name || existing.name;
        existing.preferredLanguage = payload.preferredLanguage || existing.preferredLanguage;
        existing.onboardingCompleted =
          typeof payload.onboardingCompleted === 'boolean'
            ? payload.onboardingCompleted
            : existing.onboardingCompleted;
        existing.aiExternalConsent =
          typeof payload.aiExternalConsent === 'boolean'
            ? payload.aiExternalConsent
            : existing.aiExternalConsent;
      }
      return existing;
    }

    const user = {
      _id: String(payload.sub),
      name: payload.name || 'Entrepreneur',
      email: String(payload.email).toLowerCase(),
      passwordHash: '',
      role: payload.role || 'entrepreneur',
      preferredLanguage: payload.preferredLanguage || 'en',
      onboardingCompleted: Boolean(payload.onboardingCompleted),
      aiExternalConsent: Boolean(payload.aiExternalConsent),
      isDemoAccount: Boolean(payload.isDemoAccount),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.push(user);

    if (payload.profileSnapshot && !this.profiles.some((p) => String(p.userId) === user._id)) {
      this.profiles.push({
        _id: deterministicId(`profile:${user._id}`),
        userId: user._id,
        ...payload.profileSnapshot,
        dataProvenance: 'self-reported',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    return user;
  }
}

export const demoStore = new DemoStore();
