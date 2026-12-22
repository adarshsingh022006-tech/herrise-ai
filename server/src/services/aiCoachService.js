import { env } from '../config/env.js';

const DISCLAIMER = {
  en: 'Educational guidance only — not regulated financial, tax, credit, or legal advice.',
  hi: 'केवल शैक्षिक मार्गदर्शन — यह विनियमित वित्तीय, कर, ऋण या कानूनी सलाह नहीं है।',
  mr: 'केवळ शैक्षणिक मार्गदर्शन — ही नियमन केलेली आर्थिक, कर, कर्ज किंवा कायदेशीर सल्ला नाही.',
  ta: 'கல்வி வழிகாட்டுதல் மட்டுமே — இது ஒழுங்குபடுத்தப்பட்ட நிதி, வரி, கடன் அல்லது சட்ட ஆலோசனை அல்ல.',
  te: 'విద్యాపరమైన మార్గదర్శకత్వం మాత్రమే — ఇది నియంత్రిత ఆర్థిక, పన్ను, రుణ లేదా న్యాయ సలహా కాదు.',
  bn: 'শুধুমাত্র শিক্ষামূলক দিকনির্দেশনা — এটি কোনো নিয়ন্ত্রিত আর্থিক, কর, ঋণ বা আইনি পরামর্শ নয়।',
  gu: 'માત્ર શૈક્ષણિક માર્ગદર્શન — આ નિયંત્રિત નાણાકીય, કર, લોન કે કાનૂની સલાહ નથી.',
  kn: 'ಶೈಕ್ಷಣಿಕ ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ — ಇದು ನಿಯಂತ್ರಿತ ಹಣಕಾಸು, ತೆರಿಗೆ, ಸಾಲ ಅಥವಾ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.',
};

const LANGUAGE_NAMES = {
  en: 'simple, warm English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
  te: 'Telugu',
  bn: 'Bengali',
  gu: 'Gujarati',
  kn: 'Kannada',
};

function formatINR(value) {
  return `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
}

function buildContextualSuggestedLinks(topic) {
  const map = {
    budgeting: [
      { label: 'Bookkeeping', to: '/transactions' },
      { label: 'Financial Twin', to: '/business-digital-twin' },
    ],
    emi: [
      { label: 'Financial Twin', to: '/business-digital-twin' },
      { label: 'Loan Decoder', to: '/loan-document-decoder' },
    ],
    growth: [
      { label: 'Business Growth Planner', to: '/growth-planner' },
      { label: 'Reports & Passport', to: '/passport' },
    ],
    passport: [
      { label: 'Reports & Passport', to: '/passport' },
      { label: 'Community Savings', to: '/community-savings' },
    ],
    schemes: [
      { label: 'Government Schemes', to: '/schemes' },
      { label: 'Fraud & Scam Shield', to: '/fraud-shield' },
    ],
    document: [
      { label: 'Loan Decoder', to: '/loan-document-decoder' },
      { label: 'Financial Twin', to: '/business-digital-twin' },
    ],
  };
  return (
    map[topic] || [
      { label: 'Overview', to: '/dashboard' },
      { label: 'Financial Twin', to: '/business-digital-twin' },
    ]
  );
}

function generateDeterministicEducationalReply({
  message,
  language = 'en',
  summary,
  profile,
  loanScenarios = [],
  twinScenarios = [],
}) {
  const q = message.toLowerCase();
  const avgIncome = summary?.averages?.monthlyIncome || profile?.approxMonthlySales || 0;
  const avgExpense = summary?.averages?.monthlyExpense || profile?.approxMonthlyExpenses || 0;
  const avgSurplus = avgIncome - avgExpense;
  const businessName = profile?.businessName || 'your business';
  const topExpense = summary?.expenseByCategory?.[0];
  const latestLoan = loanScenarios?.[0];
  const latestTwin = twinScenarios?.[0];

  const hasRecordData = (summary?.totals?.transactionCount || 0) > 0;
  const recordNote = hasRecordData
    ? `Based on your recorded entries for ${businessName} (average monthly income ${formatINR(avgIncome)}, average monthly expenses ${formatINR(avgExpense)}, estimated monthly cash flow ${formatINR(avgSurplus)}${topExpense ? `, largest cost category: ${topExpense.category.replace('_', ' ')} at ${formatINR(topExpense.amount)}` : ''})`
    : `You have not logged transaction history yet for ${businessName}; adding entries in Bookkeeping will tailor these illustrations to your real cash flow`;

  let topic = 'budgeting';
  let body = '';

  if (q.includes('document') || q.includes('kfs') || q.includes('clause') || q.includes('apr') || q.includes('penalty')) {
    topic = 'document';
    body = `Understanding Loan Documents & Key Facts Statements (KFS):\n\n• Interest Rate vs. APR: Nominal interest rate only measures interest on reducing principal; APR includes mandatory fees and gives a clearer annualized cost.\n• Key Clauses to Check: Prepayment/foreclosure charges, late-payment penalties, upfront fee deductions, and whether the stated EMI matches reducing-balance math.\n• Your Context: ${recordNote}.\n\nOpen Loan Decoder to upload a PDF KFS or test our fictional sample KFS and ask document-specific questions.`;
  } else if (q.includes('samuh') || q.includes('community') || q.includes('group')) {
    topic = 'passport';
    body = `Community Savings (Samuh) & Group Record-Keeping:\n\n• Open Community Savings to track group members, monthly savings contributions, internal loan requests, and repayment progress transparently.\n• Note: This is a digital record-keeping prototype with demo data—no real-money transfers are processed.`;
  } else if (q.includes('expense') || q.includes('cost') || q.includes('cash flow')) {
    topic = 'budgeting';
    const topCostText = topExpense
      ? `Your largest recorded cost category is ${topExpense.category.replace('_', ' ')} (${formatINR(topExpense.amount)} total).`
      : 'Log categorized expenses in Bookkeeping to spot your largest cost category.';
    body = `Business Expense & Cash-Flow Analysis:\n\n• ${recordNote}.\n• ${topCostText}\n• ${latestTwin?.loanAmount ? `Your saved Financial Twin ("${latestTwin.title}") models a ${formatINR(latestTwin.loanAmount)} loan.` : 'Use Financial Twin to simulate Best, Normal, and Worst cash-flow scenarios before major spending.'}`;
  } else if (q.includes('emi') || q.includes('loan') || q.includes('interest') || q.includes('कर्ज') || q.includes('व्याज')) {
    topic = 'emi';
    if (language === 'hi') {
      body = `EMI (समान मासिक किस्त) और ब्याज को समझना:\n\n1. मासिक घटते शेष (Reducing Balance) पर EMI की गणना केवल बची हुई मूल राशि पर ब्याज जोड़कर होती है।\n2. केवल नाममात्र वार्षिक ब्याज दर (Nominal Rate) ही नहीं, बल्कि प्रोसेसिंग फीस और कुल चुकाई जाने वाली राशि भी देखें।\n3. ${recordNote}।\n\nअगला कदम: Loan & EMI Simulator में 2–3 विकल्पों की तुलना करें और फिर Repayment Stress Simulator में जांचें कि बिक्री 20% कम होने पर भी क्या आप किस्त संभाल पाएंगी।`;
    } else if (language === 'mr') {
      body = `EMI आणि व्याज समजून घेणे:\n\n1. रिड्यूसिंग बॅलन्स पद्धतीत प्रत्येक महिन्यात शिल्लक राहिलेल्या मुद्दलावरच व्याज आकारले जाते.\n2. केवळ वार्षिक व्याजदराऐवजी प्रोसेसिंग फी, एकूण व्याज आणि एकूण परतफेड रक्कम तपासा.\n3. ${recordNote}.\n\nपुढचे पाऊल: Loan & EMI Simulator मध्ये वेगवेगळे पर्याय तपासा आणि विक्री २०% कमी झाल्यास ताण येतो का हे Repayment Stress Simulator मध्ये पहा.`;
    } else {
      body = `Understanding EMI, Interest, and Borrowing Questions:\n\n• Reducing Balance EMI: Interest each month is calculated only on the remaining principal, not the full initial loan amount.\n• Nominal Rate vs Total Cost: Always ask a lender for the Key Facts Statement (KFS), processing fees, late fees, and total repayment amount—not just the headline interest percentage.\n• Your Context: ${recordNote}.\n\nPractical Questions to Ask Any Lender:\n1. "Is this interest rate fixed on a monthly reducing balance or a flat rate?"\n2. "What are all upfront fees, insurance charges, or prepayment penalties?"\n3. "Can I test this monthly EMI against a slow-season revenue dip before deciding?"`;
    }
  } else if (q.includes('price') || q.includes('pricing') || q.includes('profit') || q.includes('growth') || q.includes('किंमत') || q.includes('वाढ')) {
    topic = 'growth';
    if (language === 'hi') {
      body = `व्यवसाय मूल्य निर्धारण (Pricing) और वृद्धि योजना:\n\n• कीमत तय करते समय केवल कच्चे माल की लागत न जोड़ें—गैस/बिजली, पैकेजिंग, किराया, डिलीवरी और अपने समय का मूल्य भी शामिल करें।\n• ${recordNote}।\n• Business Growth Planner में विस्तार लागत (Expansion Cost) और 10–20% मौसमी उतार-चढ़ाव डालकर Best, Base और Worst परिदृश्य देखें।`;
    } else if (language === 'mr') {
      body = `किंमत ठरवणे आणि व्यवसाय वाढ नियोजन:\n\n• वस्तू किंवा सेवेची किंमत ठरवताना कच्च्या मालाबरोबरच वीज/गॅस, पॅकेजिंग, वाहतूक आणि तुमच्या स्वतःच्या वेळेचा खर्च विचारात घ्या.\n• ${recordNote}.\n• Business Growth Planner मध्ये Best, Base आणि Worst परिस्थितीची तुलना करून ब्रेक-इव्हन कालावधी समजून घ्या.`;
    } else {
      body = `Pricing Basics & Scenario Planning:\n\n• Full Unit Cost = Raw Materials + Fuel/Utilities + Packaging + Delivery + Your Time.\n• Why Margin Matters: A small buffer per unit protects you when ingredient or material prices spike.\n• Your Context: ${recordNote}.\n\nNext Step: Open the Business Growth Planner to compare Best, Base, and Worst cases under your own assumptions before spending on new equipment or stock.`;
    }
  } else if (q.includes('passport') || q.includes('report') || q.includes('record') || q.includes('bookkeeping')) {
    topic = 'passport';
    body = `Using Your Self-Reported Financial Passport & Bookkeeping:\n\n• Why Keep Daily Records: Consistent entries show your true monthly surplus, seasonal dips, and top expense categories.\n• Your Context: ${recordNote}.\n• What the Financial Passport Is: It is a clean, user-controlled PDF summary of your own recorded entries—helpful for personal review or preparing questions for a mentor. It is NOT an official credit score, bank statement, or loan approval.`;
  } else if (q.includes('scheme') || q.includes('government') || q.includes('mentor') || q.includes('योजना')) {
    topic = 'schemes';
    body = `Navigating Schemes & Preparing for Mentors:\n\n• Verify Official Sources Only: Always confirm scheme rules, eligibility, and documents on official .gov.in portals (such as myscheme.gov.in) rather than relying on third-party messages.\n• Preparing for a Mentor Session: Bring your latest Financial Passport summary, top 2 expense categories, and 1 specific question (e.g., pricing or buffer planning).\n• Note: Scheme cards and mentor sessions in Vyapaar AI are educational demo tools.`;
  } else {
    topic = 'budgeting';
    if (language === 'hi') {
      body = `बजट, बचत और नकदी प्रवाह (Cash Flow) मार्गदर्शन:\n\n1. व्यवसाय और घर के खर्च को अलग रखें—इससे सही मासिक अधिशेष (Surplus) दिखता है।\n2. हर महीने की कुल बिक्री से सबसे पहले आवश्यक खर्च और एक छोटा आपातकालीन बचत लक्ष्य अलग करें।\n3. ${recordNote}।\n\nसुझाव: Income & Expense Manager में सप्ताह में 2 बार प्रविष्टियाँ अपडेट करें ताकि आपका डैशबोर्ड और Financial Passport सटीक रहे।`;
    } else if (language === 'mr') {
      body = `बजेट, बचत आणि रोख प्रवाह (Cash Flow) मार्गदर्शन:\n\n1. घरगुती आणि व्यवसायाचा खर्च वेगळा ठेवा—त्यामुळे खरा मासिक शिल्लक नफा स्पष्ट दिसतो.\n2. विक्री वाढली तरी लहान आपत्कालीन बचत बफर तयार ठेवा.\n3. ${recordNote}.\n\nसुचवलेले पाऊल: Income & Expense Manager मध्ये नियमित नोंदी ठेवा आणि डॅशबोर्डवर खर्च वर्गवारी तपासा.`;
    } else {
      body = `Cash-Flow, Budgeting & Savings Foundations:\n\n1. Separate Business & Household Cash: Track business stock, rent, utilities, and delivery separately from household spending so you see true business surplus.\n2. Plan for Slow Weeks: Micro-businesses often face festival or seasonal swings. Testing a 20% dip helps avoid surprises.\n3. Your Context: ${recordNote}.\n\nTry Next: Review your Expense Category Breakdown on the Dashboard and set a realistic milestone in your Savings Goal tracker.`;
    }
  }

  return {
    content: `${body}\n\n${DISCLAIMER[language] || DISCLAIMER.en}`,
    mode: 'demo-guidance',
    suggestedLinks: buildContextualSuggestedLinks(topic),
  };
}

export async function generateCoachResponse({
  message,
  language = 'en',
  aiExternalConsent = false,
  summary,
  profile,
  loanScenarios = [],
  twinScenarios = [],
}) {
  // Only call Gemini if GEMINI_API_KEY is configured AND the user explicitly granted external AI consent
  if (env.geminiApiKey && aiExternalConsent) {
    try {
      const systemContext = [
        'You are Vyapaar AI Financial Assistant (हर व्यवसाय की डिजिटल शक्ति।), an educational business and financial intelligence partner for Indian MSMEs, shopkeepers, small business owners, women entrepreneurs, and startups.',
        `Respond clearly in ${LANGUAGE_NAMES[language] || 'simple, warm English'}.`,
        'Rules:',
        '- Provide educational guidance only; explicitly state you do not give regulated financial, credit, tax, or legal advice.',
        '- Never invent user financial figures, official government schemes, lender offers, or loan approvals.',
        '- Never ask for Aadhaar, PAN, bank account numbers, passwords, or OTPs.',
        '- Explain uncertainty when assumptions are needed.',
        profile
          ? `User business context (self-reported): ${profile.businessName} (${profile.category}) in ${profile.city}, ${profile.state}.`
          : 'User business profile is not yet detailed.',
        summary
          ? `Recorded summary (from user entries): avg monthly income ₹${summary.averages?.monthlyIncome || 0}, avg monthly expense ₹${summary.averages?.monthlyExpense || 0}, avg monthly surplus ₹${summary.averages?.monthlySurplus || 0}.`
          : '',
        loanScenarios.length
          ? `Latest saved loan scenario: ${loanScenarios[0].name} (EMI ₹${loanScenarios[0].monthlyEmi}/mo on ₹${loanScenarios[0].principal}).`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        env.geminiModel
      )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemContext}\n\nUser question: ${message}` }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600,
          },
        }),
      });

      if (response.ok) {
        const json = await response.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && text.trim()) {
          return {
            content: `${text.trim()}\n\n${DISCLAIMER[language] || DISCLAIMER.en}`,
            mode: 'ai-guidance',
            suggestedLinks: buildContextualSuggestedLinks('budgeting'),
          };
        }
      }
    } catch (_err) {
      // Safe deterministic fallback if external Gemini API call fails
    }
  }

  return generateDeterministicEducationalReply({
    message,
    language,
    summary,
    profile,
    loanScenarios,
    twinScenarios,
  });
}

function buildDeterministicTwinExplanation(simulation, language = 'en') {
  const { inputs, scenarios } = simulation;
  const { optimistic, expected, conservative } = scenarios;
  const months = inputs.forecastMonths;
  const inv = formatINR(inputs.extraInvestment);

  const conMsgEn = conservative.investmentRecovered
    ? `Even in the conservative scenario, cumulative incremental cash flow recovers the ${inv} investment within ${months} months (around month ${conservative.breakEvenMonthInHorizon || 1}).`
    : `In the conservative scenario, the ${inv} investment is not recovered within ${months} months.`;

  const expMsgEn = expected.investmentRecovered
    ? `In the expected scenario, projected monthly net cash flow is ${formatINR(expected.projectedMonthlyNetCashFlow)} and the investment is recovered around month ${expected.breakEvenMonthInHorizon || 1}.`
    : `In the expected scenario, projected monthly net cash flow is ${formatINR(expected.projectedMonthlyNetCashFlow)}, and the ${inv} investment is not recovered within ${months} months.`;

  if (language === 'hi') {
    const conHi = conservative.investmentRecovered
      ? `रूढ़िवादी (Conservative) परिदृश्य में भी ${months} महीनों के भीतर ${inv} का निवेश वापस निकलता दिखता है।`
      : `रूढ़िवादी (Conservative) परिदृश्य में, ${months} महीनों के भीतर ${inv} का निवेश वापस नहीं निकलता है।`;
    return {
      mode: 'demo-guidance',
      explanation: `डिजिटल ट्विन सारांश (${months} माह):\n• अपेक्षित (Expected) मासिक शुद्ध नकदी प्रवाह: ${formatINR(expected.projectedMonthlyNetCashFlow)} (कुल ${formatINR(expected.totalCumulativeCashFlow)})।\n• आशावादी (Optimistic) मासिक शुद्ध नकदी प्रवाह: ${formatINR(optimistic.projectedMonthlyNetCashFlow)}।\n• ${conHi}\n\nयह केवल आपकी मान्यताओं पर आधारित शैक्षिक गणना है—भविष्य के लाभ की कोई गारंटी नहीं है।`,
    };
  }

  if (language === 'mr') {
    const conMr = conservative.investmentRecovered
      ? `सावध (Conservative) परिस्थितीतही ${months} महिन्यांत ${inv} ची गुंतवणूक परत मिळू शकते.`
      : `सावध (Conservative) परिस्थितीत, ${months} महिन्यांच्या आत ${inv} ची गुंतवणूक परत मिळत नाही.`;
    return {
      mode: 'demo-guidance',
      explanation: `बिझनेस डिजिटल ट्विन सारांश (${months} महिने):\n• अपेक्षित (Expected) मासिक निव्वळ रोख प्रवाह: ${formatINR(expected.projectedMonthlyNetCashFlow)}.\n• आशावादी (Optimistic) मासिक निव्वळ रोख प्रवाह: ${formatINR(optimistic.projectedMonthlyNetCashFlow)}.\n• ${conMr}\n\nही केवळ तुमच्या गृहितकांवर आधारित शैक्षणिक गणना आहे—नफ्याची कोणतीही हमी नाही.`,
    };
  }

  return {
    mode: 'demo-guidance',
    explanation: `Digital Twin Educational Summary (${months}-Month Horizon):\n• ${expMsgEn}\n• In the optimistic scenario, projected monthly net cash flow reaches ${formatINR(optimistic.projectedMonthlyNetCashFlow)} (cumulative ${formatINR(optimistic.totalCumulativeCashFlow)}).\n• ${conMsgEn}\n\nNote: These numbers are deterministic calculations from your assumptions—never a guarantee of future profits. ${DISCLAIMER.en}`,
  };
}

export async function explainBusinessTwin({
  simulation,
  language = 'en',
  aiExternalConsent = false,
}) {
  const deterministic = buildDeterministicTwinExplanation(simulation, language);

  if (env.geminiApiKey && aiExternalConsent) {
    try {
      const prompt = [
        `Explain these pre-calculated micro-business simulation numbers in simple, clear ${LANGUAGE_NAMES[language] || 'English'}.`,
        'CRITICAL RULES:',
        '- Repeat ONLY the exact numbers provided below; do NOT invent or recalculate any numbers.',
        '- Explicitly mention whether the conservative scenario recovers the investment within the chosen period.',
        '- Clearly state this is an educational what-if illustration, never a profit guarantee.',
        `Inputs: Monthly revenue ₹${simulation.inputs.currentMonthlyRevenue}, Extra investment ₹${simulation.inputs.extraInvestment}, Horizon ${simulation.inputs.forecastMonths} months.`,
        `Optimistic monthly net cash flow: ₹${simulation.scenarios.optimistic.projectedMonthlyNetCashFlow}, recovered: ${simulation.scenarios.optimistic.investmentRecovered}.`,
        `Expected monthly net cash flow: ₹${simulation.scenarios.expected.projectedMonthlyNetCashFlow}, recovered: ${simulation.scenarios.expected.investmentRecovered}.`,
        `Conservative monthly net cash flow: ₹${simulation.scenarios.conservative.projectedMonthlyNetCashFlow}, recovered: ${simulation.scenarios.conservative.investmentRecovered}.`,
      ].join('\n');

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        env.geminiModel
      )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 350 },
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text?.trim()) {
          return {
            mode: 'ai-guidance',
            explanation: `${text.trim()}\n\n${DISCLAIMER[language] || DISCLAIMER.en}`,
          };
        }
      }
    } catch {
      // Fallback to deterministic explanation
    }
  }

  return deterministic;
}

export async function explainLoanDecisionTwin({
  simulation,
  language = 'en',
  aiExternalConsent = false,
}) {
  const { inputs, loanSummary, scenarios } = simulation;
  const { best, normal, worst } = scenarios;

  const deterministicText =
    language === 'hi'
      ? `फाइनेंशियल डिसीजन ट्विन अनुमान (${formatINR(inputs.loanAmount)} ऋण @ ${inputs.interestRate}%, ${inputs.loanDurationMonths} माह):\n• अनुमानित मासिक EMI: ${formatINR(loanSummary.estimatedEmi)} (कुल पुनर्भुगतान: ${formatINR(loanSummary.totalRepayment)})।\n• सामान्य (Normal) स्थिति: मासिक नकदी प्रवाह अनुमान ${formatINR(normal.estimatedMonthlyCashFlow)} (${normal.affordabilityIndicator})।\n• सर्वोत्तम (Best) बनाम सबसे खराब (Worst): ${formatINR(best.estimatedMonthlyCashFlow)} बनाम ${formatINR(worst.estimatedMonthlyCashFlow)} मासिक।\n\nयह केवल आपकी मान्यताओं पर आधारित अनुमान है—ऋण स्वीकृति या पुनर्भुगतान क्षमता की कोई गारंटी नहीं है।`
      : `Financial Decision Twin Estimates (${formatINR(inputs.loanAmount)} loan @ ${inputs.interestRate}% over ${inputs.loanDurationMonths} months):\n• Estimated Reducing-Balance EMI: ${formatINR(loanSummary.estimatedEmi)}/month (Estimated Total Repayment: ${formatINR(loanSummary.totalRepayment)}).\n• Normal-Case Estimated Monthly Cash Flow: ${formatINR(normal.estimatedMonthlyCashFlow)} (${normal.affordabilityIndicator}).\n• Best-Case vs. Worst-Case Range: ${formatINR(best.estimatedMonthlyCashFlow)} to ${formatINR(worst.estimatedMonthlyCashFlow)} per month after operating expenses, existing commitments, and estimated EMI.\n\nAll outputs are estimates based strictly on your assumptions — never a guarantee of business success, loan approval, or repayment capacity. ${DISCLAIMER[language] || DISCLAIMER.en}`;

  if (env.geminiApiKey && aiExternalConsent) {
    try {
      const prompt = [
        `Explain these pre-calculated Loan Decision Twin estimates in simple ${LANGUAGE_NAMES[language] || 'English'}.`,
        'RULES: Use ONLY these exact figures. Clearly state they are estimates from user assumptions, not loan approval or repayment guarantees.',
        `Loan: ₹${inputs.loanAmount}, Rate: ${inputs.interestRate}%, Tenure: ${inputs.loanDurationMonths} months, EMI: ₹${loanSummary.estimatedEmi}.`,
        `Best cash flow: ₹${best.estimatedMonthlyCashFlow}/mo, Normal: ₹${normal.estimatedMonthlyCashFlow}/mo, Worst: ₹${worst.estimatedMonthlyCashFlow}/mo (${worst.affordabilityIndicator}).`,
      ].join('\n');
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        env.geminiModel
      )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 350 },
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text?.trim()) {
          return { mode: 'ai-guidance', explanation: `${text.trim()}\n\n${DISCLAIMER[language] || DISCLAIMER.en}` };
        }
      }
    } catch {
      // fallback
    }
  }

  return { mode: 'demo-guidance', explanation: deterministicText };
}

export async function answerLoanDocumentQuestion({
  question,
  analysis,
  language = 'en',
  aiExternalConsent = false,
}) {
  const q = String(question || '').toLowerCase();
  const fieldMap = new Map((analysis?.fields || []).map((f) => [f.key, f]));
  const getVal = (key) => fieldMap.get(key)?.displayValue || 'Not found in uploaded document.';
  const getExcerpt = (key) => fieldMap.get(key)?.sourceExcerpt || '';

  let answer = '';
  if (q.includes('interest') || q.includes('rate') || q.includes('apr') || q.includes('ब्याज')) {
    answer = `Document Interest & APR:\n• Stated Interest Rate: ${getVal('interestRate')}\n• Stated APR: ${getVal('statedApr')}\n${getExcerpt('interestRate') !== 'Not found in uploaded document.' ? `Source Excerpt: "${getExcerpt('interestRate')}"` : ''}\nNote: Nominal interest rate excludes upfront fees; APR reflects annualized total borrowing cost when disclosed.`;
  } else if (q.includes('late') || q.includes('penalty') || q.includes('overdue') || q.includes('जुर्माना')) {
    answer = `Late-Payment Charges in Document:\n• ${getVal('latePaymentCharges')}\nAlways ask the lender whether penalties apply per day or per month and whether there is a grace period.`;
  } else if (q.includes('prepay') || q.includes('foreclos') || q.includes('early') || q.includes('close')) {
    answer = `Prepayment / Foreclosure Terms in Document:\n• ${getVal('prepaymentTerms')}\nConfirm in writing whether closing the loan early requires advance notice or a percentage penalty.`;
  } else if (q.includes('fee') || q.includes('charge') || q.includes('processing')) {
    answer = `Processing Fees in Document:\n• ${getVal('processingFees')}\nAsk whether this fee is deducted from the sanctioned principal before disbursement or paid separately.`;
  } else if (q.includes('emi') || q.includes('repay') || q.includes('total') || q.includes('mismatch') || q.includes('differ')) {
    const flagsText = analysis?.inconsistencyFlags?.length
      ? `\n\nReview Flags:\n• ${analysis.inconsistencyFlags.join('\n• ')}`
      : '';
    answer = `Repayment Summary from Document:\n• Principal: ${getVal('principal')}\n• Tenure: ${getVal('tenureMonths')}\n• Monthly EMI: ${getVal('emi')}\n• Total Repayment: ${getVal('totalRepayment')}${flagsText}`;
  } else {
    answer = `Document Overview:\n• Principal: ${getVal('principal')} | Tenure: ${getVal('tenureMonths')} | Rate: ${getVal('interestRate')} | APR: ${getVal('statedApr')} | EMI: ${getVal('emi')}\n• Processing Fees: ${getVal('processingFees')}\n• Late Charges: ${getVal('latePaymentCharges')}\n• Prepayment Terms: ${getVal('prepaymentTerms')}\n\nAsk about any specific clause (such as APR, late fees, prepayment, or EMI difference) for a simpler breakdown.`;
  }

  if (env.geminiApiKey && aiExternalConsent) {
    try {
      const prompt = [
        `Answer the user's follow-up question about an uploaded loan document in simple ${LANGUAGE_NAMES[language] || 'English'}.`,
        'CRITICAL RULES: Use ONLY the extracted fields below. If a field says "Not found in uploaded document.", state clearly that it was not found—NEVER invent rates, fees, or clauses.',
        `Extracted fields: ${JSON.stringify((analysis?.fields || []).map((f) => ({ label: f.label, value: f.displayValue })))}`,
        `Flags: ${(analysis?.inconsistencyFlags || []).join(' | ') || 'None'}`,
        `Question: ${question}`,
      ].join('\n');
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        env.geminiModel
      )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 350 },
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const txt = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt?.trim()) {
          return {
            mode: 'ai-guidance',
            answer: `${txt.trim()}\n\nAI-generated educational explanation. Verify all details against the original lender document.`,
          };
        }
      }
    } catch {
      // fallback to grounded deterministic answer
    }
  }

  return {
    mode: 'demo-guidance',
    answer: `${answer}\n\nAI-generated educational explanation. Verify all details against the original lender document.`,
  };
}
