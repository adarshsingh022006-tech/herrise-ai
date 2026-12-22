import bcrypt from 'bcryptjs';

/**
 * Generates deterministic fictional demo data for Asha Patil (Asha Tiffin Services, Pune)
 * and supporting Demo Mentor / Admin / Scheme / Educational Content records.
 * Used both by scripts/seed.js (MongoDB) and the non-persistent demo preview fallback.
 */
export async function buildSeedDataset() {
  const passwordHash = await bcrypt.hash('HerRiseDemo@2026', 10);

  const now = new Date();
  const monthsAgoDate = (monthsAgo, day) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day, 10, 0, 0));
    return d;
  };

  const formatFutureDate = (daysAhead) => {
    const d = new Date(now.getTime() + daysAhead * 86400000);
    return d.toISOString().slice(0, 10);
  };

  const users = [
    {
      key: 'asha',
      name: 'Asha Patil',
      email: 'asha@herrise.demo',
      passwordHash,
      role: 'entrepreneur',
      preferredLanguage: 'en',
      onboardingCompleted: true,
      aiExternalConsent: false,
      isDemoAccount: true,
    },
    {
      key: 'mentor',
      name: 'Meera Deshmukh',
      email: 'mentor@herrise.demo',
      passwordHash,
      role: 'mentor',
      preferredLanguage: 'en',
      onboardingCompleted: true,
      aiExternalConsent: false,
      isDemoAccount: true,
    },
    {
      key: 'admin',
      name: 'Vyapaar AI Demo Admin',
      email: 'admin@herrise.demo',
      passwordHash,
      role: 'admin',
      preferredLanguage: 'en',
      onboardingCompleted: true,
      aiExternalConsent: false,
      isDemoAccount: true,
    },
  ];

  const ashaProfile = {
    displayName: 'Asha Patil',
    businessName: 'Asha Tiffin Services',
    category: 'tiffin_service',
    city: 'Pune',
    state: 'Maharashtra',
    operatingPeriodMonths: 22,
    approxMonthlySales: 48000,
    approxMonthlyExpenses: 31500,
    financialGoals: [
      'Build a 3-month business emergency buffer',
      'Upgrade kitchen steamer and insulated tiffin boxes',
      'Keep clear monthly bookkeeping records',
    ],
    dataProvenance: 'demo',
  };

  // 6 months of realistic fictional tiffin-service cash flow
  const monthlyTemplates = [
    { m: 5, sales1: 22500, sales2: 20500, stock: 16200, rent: 5500, util: 2200, trans: 2100, mkt: 800, sal: 4000, misc: 900 },
    { m: 4, sales1: 24000, sales2: 21800, stock: 16800, rent: 5500, util: 2300, trans: 2250, mkt: 950, sal: 4000, misc: 850 },
    { m: 3, sales1: 21000, sales2: 19500, stock: 15400, rent: 5500, util: 2150, trans: 2000, mkt: 600, sal: 4000, misc: 1100 },
    { m: 2, sales1: 25500, sales2: 23200, stock: 17400, rent: 5500, util: 2400, trans: 2400, mkt: 1100, sal: 4500, misc: 950 },
    { m: 1, sales1: 26800, sales2: 24400, stock: 18100, rent: 5500, util: 2500, trans: 2450, mkt: 1000, sal: 4500, misc: 1050 },
    { m: 0, sales1: 25900, sales2: 23600, stock: 17500, rent: 5500, util: 2350, trans: 2300, mkt: 900, sal: 4500, misc: 900 },
  ];

  const ashaTransactions = [];
  for (const t of monthlyTemplates) {
    ashaTransactions.push(
      {
        date: monthsAgoDate(t.m, 4),
        type: 'income',
        amount: t.sales1,
        category: 'sales',
        notes: 'Monthly office & student tiffin subscriptions (Batch A - Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 18),
        type: 'income',
        amount: t.sales2,
        category: 'sales',
        notes: 'Weekly meal boxes & catering orders (Batch B - Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 5),
        type: 'expense',
        amount: t.stock,
        category: 'stock_materials',
        notes: 'Grains, fresh vegetables, cooking oil & spices (Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 6),
        type: 'expense',
        amount: t.rent,
        category: 'rent',
        notes: 'Kitchen space monthly rent (Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 10),
        type: 'expense',
        amount: t.util,
        category: 'utilities',
        notes: 'LPG cylinders, electricity & water (Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 14),
        type: 'expense',
        amount: t.trans,
        category: 'transportation',
        notes: 'Local delivery fuel & packaging transport (Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 16),
        type: 'expense',
        amount: t.mkt,
        category: 'marketing',
        notes: 'Local flyers & WhatsApp catalogue printing (Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 20),
        type: 'expense',
        amount: t.sal,
        category: 'salaries',
        notes: 'Part-time kitchen helper stipend (Sample)',
        provenance: 'demo',
      },
      {
        date: monthsAgoDate(t.m, 23),
        type: 'expense',
        amount: t.misc,
        category: 'misc',
        notes: 'Containers & cleaning supplies (Sample)',
        provenance: 'demo',
      }
    );
  }

  const ashaSavingsGoals = [
    {
      title: 'Kitchen Equipment & Emergency Buffer (Sample)',
      targetAmount: 45000,
      currentSaved: 18500,
      targetDate: new Date(now.getTime() + 150 * 86400000),
      provenance: 'demo',
    },
  ];

  const ashaLoanScenarios = [
    {
      name: 'Commercial Steamer & Packaging (Sample)',
      principal: 50000,
      annualRate: 12,
      tenureMonths: 12,
      processingFee: 500,
      provenance: 'demo',
    },
    {
      name: 'SHG Community Pool Illustration (0% Rate)',
      principal: 24000,
      annualRate: 0,
      tenureMonths: 12,
      processingFee: 0,
      provenance: 'demo',
    },
  ];

  const ashaGrowthScenarios = [
    {
      title: 'Add 25 Corporate Tiffin Subscriptions (Sample)',
      currentSalesVolume: 320,
      averageSaleValue: 150,
      operatingCosts: 33500,
      expansionCost: 30000,
      salesChangePercent: 25,
      expenseChangePercent: 14,
      seasonalFluctuationPercent: 12,
      provenance: 'demo',
    },
  ];

  const ashaBusinessTwinScenarios = [
    {
      title: 'Asha ₹2,00,000 Kitchen Expansion Loan Decision (Demo)',
      scenarioType: 'loan_decision',
      loanAmount: 200000,
      interestRate: 13,
      loanDurationMonths: 24,
      currentMonthlyIncome: 48000,
      monthlyOperatingExpenses: 32000,
      existingCommitments: 3000,
      expectedIncomeImpactPercent: 15,
      provenance: 'demo',
    },
    {
      title: 'Asha Kitchen Equipment Twin (₹30,000 Demo)',
      scenarioType: 'equipment_investment',
      currentMonthlyRevenue: 48000,
      variableExpenses: 22000,
      fixedExpenses: 10000,
      extraInvestment: 30000,
      additionalMonthlyCosts: 1500,
      expectedSalesChangePercent: 25,
      forecastMonths: 6,
      optimisticDeltaPercent: 15,
      conservativeDeltaPercent: 15,
      provenance: 'demo',
    },
  ];

  const ashaCommunityGroups = [
    {
      name: 'Pragati Small Business Samuh (Demo)',
      description:
        'Synthetic demo Self-Help / community savings group showing pooled monthly deposits and transparent internal loan tracking.',
      meetingFrequency: 'monthly',
      monthlyContributionAmount: 1500,
      isDemoData: true,
      members: [
        { key: 'm1', name: 'Asha Patil', role: 'lead', businessType: 'Tiffin Service' },
        { key: 'm2', name: 'Rekha Shinde', role: 'treasurer', businessType: 'Tailoring Shop' },
        { key: 'm3', name: 'Sunita Pawar', role: 'member', businessType: 'Beauty Parlour' },
        { key: 'm4', name: 'Ramesh Verma', role: 'member', businessType: 'Kirana & Tea Stall' },
      ],
      contributions: [
        { memberKey: 'm1', amount: 1500, date: monthsAgoDate(1, 5), notes: 'Monthly pool deposit (Sample)' },
        { memberKey: 'm2', amount: 1500, date: monthsAgoDate(1, 5), notes: 'Monthly pool deposit (Sample)' },
        { memberKey: 'm3', amount: 1500, date: monthsAgoDate(1, 6), notes: 'Monthly pool deposit (Sample)' },
        { memberKey: 'm4', amount: 1500, date: monthsAgoDate(1, 6), notes: 'Monthly pool deposit (Sample)' },
        { memberKey: 'm1', amount: 1500, date: monthsAgoDate(0, 5), notes: 'Current month deposit (Sample)' },
        { memberKey: 'm2', amount: 1500, date: monthsAgoDate(0, 5), notes: 'Current month deposit (Sample)' },
        { memberKey: 'm3', amount: 1500, date: monthsAgoDate(0, 6), notes: 'Current month deposit (Sample)' },
        { memberKey: 'm4', amount: 1500, date: monthsAgoDate(0, 6), notes: 'Current month deposit (Sample)' },
      ],
      loanRequests: [
        {
          memberKey: 'm2',
          amount: 6000,
          purpose: 'Overlock sewing machine repair & stock (Demo)',
          interestRate: 6,
          tenureMonths: 6,
          status: 'approved_demo',
          amountRepaid: 2000,
          repayments: [
            { amount: 1000, date: monthsAgoDate(1, 15), notes: 'Installment 1 (Sample)' },
            { amount: 1000, date: monthsAgoDate(0, 15), notes: 'Installment 2 (Sample)' },
          ],
        },
      ],
    },
  ];

  const mentors = [
    {
      key: 'meera',
      userKey: 'mentor',
      name: 'Meera Deshmukh',
      label: 'Demo Mentor',
      bio: 'Fictional demo mentor profile specializing in daily bookkeeping, separating household and business cash, and simple pricing exercises for food and tailoring micro-businesses.',
      expertise: ['budgeting', 'bookkeeping'],
      languages: ['English', 'Marathi', 'Hindi'],
      cityState: 'Pune, Maharashtra',
      isActive: true,
      isFictionalDemo: true,
    },
    {
      key: 'kavita',
      userKey: null,
      name: 'Kavita Kulkarni',
      label: 'Demo Mentor',
      bio: 'Fictional demo mentor profile focused on helping micro-entrepreneurs plan seasonal inventory, estimate break-even timelines, and prepare questions before speaking with lenders.',
      expertise: ['microbusiness_growth', 'financial_education'],
      languages: ['English', 'Hindi', 'Marathi'],
      cityState: 'Nashik, Maharashtra',
      isActive: true,
      isFictionalDemo: true,
    },
    {
      key: 'priya',
      userKey: null,
      name: 'Priya Nair',
      label: 'Demo Mentor',
      bio: 'Fictional demo mentor profile covering cash-flow stress awareness, savings habit design, and reading loan repayment schedules carefully.',
      expertise: ['financial_education', 'budgeting'],
      languages: ['English', 'Hindi'],
      cityState: 'Bengaluru, Karnataka',
      isActive: true,
      isFictionalDemo: true,
    },
  ];

  const availabilityTemplates = [
    { mentorKey: 'meera', date: formatFutureDate(2), timeSlot: '11:00 AM - 11:30 AM', isBooked: true },
    { mentorKey: 'meera', date: formatFutureDate(3), timeSlot: '04:00 PM - 04:30 PM', isBooked: false },
    { mentorKey: 'meera', date: formatFutureDate(5), timeSlot: '10:30 AM - 11:00 AM', isBooked: false },
    { mentorKey: 'kavita', date: formatFutureDate(2), timeSlot: '02:00 PM - 02:30 PM', isBooked: false },
    { mentorKey: 'kavita', date: formatFutureDate(4), timeSlot: '05:00 PM - 05:30 PM', isBooked: false },
    { mentorKey: 'priya', date: formatFutureDate(3), timeSlot: '11:30 AM - 12:00 PM', isBooked: false },
    { mentorKey: 'priya', date: formatFutureDate(6), timeSlot: '03:00 PM - 03:30 PM', isBooked: false },
  ];

  const schemes = [
    {
      title: 'Demo Sample: Micro-Enterprise Credit Awareness Guide',
      category: 'demo_sample',
      intendedBeneficiaries: 'Women running informal or newly registered micro-businesses (Demo placeholder)',
      purpose: 'Educational placeholder showing how to review collateral-free credit concepts and compare official lender Key Facts Statements before applying anywhere.',
      officialReferenceUrl: 'https://www.myscheme.gov.in/',
      requiredDocumentsNote: 'Demo — verify with official government portal (myscheme.gov.in) for real scheme document rules.',
      howToVerify: 'Visit myscheme.gov.in, search by your state and business category, and verify eligibility directly on the official .gov.in portal.',
      isDemoSample: true,
      lastUpdatedLabel: '2026-11-25 (Demo Sample)',
    },
    {
      title: 'Demo Sample: Udyam Registration Information Card',
      category: 'digital_tools',
      intendedBeneficiaries: 'Micro and small enterprise owners seeking formal MSME registration info (Demo summary)',
      purpose: 'Helps entrepreneurs learn why official MSME registration exists and where to read official government steps without paying third-party middlemen.',
      officialReferenceUrl: 'https://udyamregistration.gov.in/',
      requiredDocumentsNote: 'Verify current official requirements directly on udyamregistration.gov.in; Vyapaar AI does not collect Aadhaar/PAN.',
      howToVerify: 'Open udyamregistration.gov.in directly in your browser and confirm domain ends in .gov.in.',
      isDemoSample: true,
      lastUpdatedLabel: '2026-11-25 (Demo Sample)',
    },
    {
      title: 'Demo Sample: Women Entrepreneurship Skill & Training Directory',
      category: 'skill_training',
      intendedBeneficiaries: 'Self-employed women in tailoring, food processing, beauty, and local retail (Demo placeholder)',
      purpose: 'Sample directory entry illustrating how state-level skill workshops, packaging training, and SHG mentorship programs are catalogued.',
      officialReferenceUrl: 'https://www.india.gov.in/',
      requiredDocumentsNote: 'Demo — verify with official government portal or District Industries Centre (DIC).',
      howToVerify: 'Check india.gov.in or your local District Industries Centre notice board for current batch dates and requirements.',
      isDemoSample: true,
      lastUpdatedLabel: '2026-11-25 (Demo Sample)',
    },
    {
      title: 'Demo Sample: State Women Development & SHG Support Overview',
      category: 'women_enterprise',
      intendedBeneficiaries: 'Self-Help Group (SHG) members and rural/urban women micro-entrepreneurs (Demo placeholder)',
      purpose: 'Sample overview explaining how SHG bookkeeping records and group savings help prepare questions for formal institutions.',
      officialReferenceUrl: 'https://www.myscheme.gov.in/',
      requiredDocumentsNote: 'Demo — verify with official government portal and local SHG federation office.',
      howToVerify: 'Search state women development schemes on myscheme.gov.in and confirm terms on the official department site.',
      isDemoSample: true,
      lastUpdatedLabel: '2026-11-25 (Demo Sample)',
    },
  ];

  const educationalContent = [
    {
      title: 'Separating Kitchen & Household Cash',
      topic: 'bookkeeping',
      summary: 'Keep a small dedicated pouch or separate notebook for daily business sales and raw material purchases so household spending never masks true business surplus.',
      keyTakeaways: [
        'Record every sale and purchase on the same day.',
        'Pay yourself a fixed weekly household draw instead of taking random cash.',
        'Review monthly net surplus before planning any new purchase.',
      ],
      language: 'en',
      isPublished: true,
    },
    {
      title: 'Understanding Reducing Balance EMI vs Flat Rate',
      topic: 'emi_basics',
      summary: 'A reducing balance rate charges interest only on the remaining unpaid principal each month, whereas a flat rate charges interest on the full original amount throughout.',
      keyTakeaways: [
        'Always ask lenders for the annual reducing rate, all fees, and total repayment amount.',
        'Nominal annual interest rate alone does not include processing fees.',
        'Test a 20% income dip in the Stress Simulator before committing to any monthly installment.',
      ],
      language: 'en',
      isPublished: true,
    },
    {
      title: 'Pricing Handmade & Tiffin Orders Sustainably',
      topic: 'pricing',
      summary: 'Price per unit must cover raw materials, fuel/electricity, packaging, delivery cost, and your own labor hours—not just ingredient cost.',
      keyTakeaways: [
        'List hidden costs like gas, oil, thread, and travel.',
        'Add a fair margin for your time and equipment wear.',
        'Check competitor prices in your neighbourhood before discounting.',
      ],
      language: 'en',
      isPublished: true,
    },
  ];

  return {
    users,
    ashaProfile,
    ashaTransactions,
    ashaSavingsGoals,
    ashaLoanScenarios,
    ashaGrowthScenarios,
    ashaBusinessTwinScenarios,
    ashaCommunityGroups,
    mentors,
    availabilityTemplates,
    schemes,
    educationalContent,
  };
}
