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

class DemoStore {
  constructor() {
    this.initialized = false;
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
    const data = await buildSeedDataset();
    const userIdByKey = {};

    this.users = data.users.map((u) => {
      const id = genId();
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
        _id: genId(),
        userId: ashaId,
        ...data.ashaProfile,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    this.transactions = data.ashaTransactions.map((tx) => ({
      _id: genId(),
      userId: ashaId,
      ...tx,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.savingsGoals = data.ashaSavingsGoals.map((g) => ({
      _id: genId(),
      userId: ashaId,
      ...g,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.loanScenarios = data.ashaLoanScenarios.map((ls) => {
      const calc = calculateEMI(ls);
      return {
        _id: genId(),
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

    this.growthScenarios = data.ashaGrowthScenarios.map((gs) => {
      const calc = calculateGrowthSimulation(gs);
      return {
        _id: genId(),
        userId: ashaId,
        ...gs,
        projectedMonthlySurplusBase: calc.scenarios.base.projectedMonthlySurplus,
        breakEvenMonthsBase: calc.scenarios.base.breakEvenMonths,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });

    this.businessTwinScenarios = data.ashaBusinessTwinScenarios.map((ts) => {
      const sim = calculateBusinessTwinSimulation(ts);
      return {
        _id: genId(),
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
      const id = genId();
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
    this.availabilities = data.availabilityTemplates.map((slot) => {
      const record = {
        _id: genId(),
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
          _id: genId(),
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

    this.schemes = data.schemes.map((s) => ({
      _id: genId(),
      ...s,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.educationalContent = data.educationalContent.map((c) => ({
      _id: genId(),
      ...c,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    this.feedback = [
      {
        _id: genId(),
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
}

export const demoStore = new DemoStore();
