import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { buildSeedDataset } from '../data/seedFixture.js';
import {
  calculateBusinessTwinSimulation,
  calculateEMI,
  calculateGrowthSimulation,
} from '../utils/financialMath.js';
import { User } from '../models/User.js';
import { BusinessProfile } from '../models/BusinessProfile.js';
import { Transaction } from '../models/Transaction.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { LoanScenario } from '../models/LoanScenario.js';
import { GrowthScenario } from '../models/GrowthScenario.js';
import { BusinessTwinScenario } from '../models/BusinessTwinScenario.js';
import { Mentor } from '../models/Mentor.js';
import { MentorAvailability } from '../models/MentorAvailability.js';
import { ConsultationBooking } from '../models/ConsultationBooking.js';
import { Scheme } from '../models/Scheme.js';
import { EducationalContent } from '../models/EducationalContent.js';
import { AppFeedback } from '../models/AppFeedback.js';

export async function runSeed() {
  await mongoose.connect(env.mongodbUri);
  console.log('[Seed] Connected to MongoDB:', env.mongodbUri);

  const data = await buildSeedDataset();

  // Clear previous demo data cleanly
  await Promise.all([
    User.deleteMany({ email: { $in: data.users.map((u) => u.email) } }),
    Scheme.deleteMany({ isDemoSample: true }),
    EducationalContent.deleteMany({}),
    Mentor.deleteMany({ isFictionalDemo: true }),
  ]);

  const createdUsers = {};
  for (const u of data.users) {
    const doc = await User.create({
      name: u.name,
      email: u.email,
      passwordHash: u.passwordHash,
      role: u.role,
      preferredLanguage: u.preferredLanguage,
      onboardingCompleted: u.onboardingCompleted,
      aiExternalConsent: u.aiExternalConsent,
      isDemoAccount: u.isDemoAccount,
    });
    createdUsers[u.key] = doc;
  }

  const ashaId = createdUsers.asha._id;
  await Promise.all([
    BusinessProfile.deleteMany({ userId: ashaId }),
    Transaction.deleteMany({ userId: ashaId }),
    SavingsGoal.deleteMany({ userId: ashaId }),
    LoanScenario.deleteMany({ userId: ashaId }),
    GrowthScenario.deleteMany({ userId: ashaId }),
    BusinessTwinScenario.deleteMany({ userId: ashaId }),
    ConsultationBooking.deleteMany({ userId: ashaId }),
  ]);

  await BusinessProfile.create({ userId: ashaId, ...data.ashaProfile });
  await Transaction.insertMany(data.ashaTransactions.map((t) => ({ userId: ashaId, ...t })));
  await SavingsGoal.insertMany(data.ashaSavingsGoals.map((g) => ({ userId: ashaId, ...g })));

  await LoanScenario.insertMany(
    data.ashaLoanScenarios.map((ls) => {
      const calc = calculateEMI(ls);
      return {
        userId: ashaId,
        ...ls,
        monthlyEmi: calc.monthlyEmi,
        totalInterest: calc.totalInterest,
        totalScheduledRepayments: calc.totalScheduledRepayments,
        totalAmountWithFee: calc.totalAmountWithFee,
      };
    })
  );

  await GrowthScenario.insertMany(
    data.ashaGrowthScenarios.map((gs) => {
      const calc = calculateGrowthSimulation(gs);
      return {
        userId: ashaId,
        ...gs,
        projectedMonthlySurplusBase: calc.scenarios.base.projectedMonthlySurplus,
        breakEvenMonthsBase: calc.scenarios.base.breakEvenMonths,
      };
    })
  );

  await BusinessTwinScenario.insertMany(
    data.ashaBusinessTwinScenarios.map((ts) => {
      const sim = calculateBusinessTwinSimulation(ts);
      return {
        userId: ashaId,
        ...ts,
        expectedMonthlyNetCashFlow: sim.scenarios.expected.projectedMonthlyNetCashFlow,
        conservativeRecovered: sim.scenarios.conservative.investmentRecovered,
        expectedBreakEvenMonths: sim.scenarios.expected.estimatedBreakEvenMonths,
      };
    })
  );

  const mentorDocs = {};
  for (const m of data.mentors) {
    const doc = await Mentor.create({
      userId: m.userKey ? createdUsers[m.userKey]._id : null,
      name: m.name,
      label: m.label,
      bio: m.bio,
      expertise: m.expertise,
      languages: m.languages,
      cityState: m.cityState,
      isActive: m.isActive,
      isFictionalDemo: m.isFictionalDemo,
    });
    mentorDocs[m.key] = doc;
  }

  await MentorAvailability.deleteMany({
    mentorId: { $in: Object.values(mentorDocs).map((m) => m._id) },
  });

  let bookedSlot = null;
  for (const slot of data.availabilityTemplates) {
    const doc = await MentorAvailability.create({
      mentorId: mentorDocs[slot.mentorKey]._id,
      date: slot.date,
      timeSlot: slot.timeSlot,
      isBooked: slot.isBooked,
    });
    if (slot.isBooked && !bookedSlot) bookedSlot = doc;
  }

  if (bookedSlot) {
    await ConsultationBooking.create({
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
    });
  }

  await Scheme.insertMany(data.schemes);
  await EducationalContent.insertMany(data.educationalContent);
  await AppFeedback.create({
    userId: ashaId,
    role: 'entrepreneur',
    category: 'usability',
    rating: 5,
    message: 'Sample feedback: Marathi and Hindi labels help me track weekly tiffin costs easily.',
    status: 'new',
  });

  console.log('[Seed] Successfully seeded HerRise AI fictional demo data.');
  await mongoose.disconnect();
}

if (process.argv[1]?.endsWith('seed.js')) {
  runSeed().catch((err) => {
    console.error('[Seed] Failed:', err.message);
    process.exit(1);
  });
}
