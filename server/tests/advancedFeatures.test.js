import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { demoStore } from '../src/services/demoStore.js';
import { parseVoiceTranscript } from '../src/services/voiceParserService.js';
import {
  calculateBusinessTwinSimulation,
  calculateLoanDecisionTwin,
} from '../src/utils/financialMath.js';
import {
  analyzeLoanDocumentText,
  maskSensitiveDetails,
  SAMPLE_KFS_DOCUMENTS,
  validateUploadedFileSignature,
} from '../src/services/loanDecoderService.js';
import { analyzeSuspiciousMessage } from '../src/services/fraudShieldService.js';

let server;
let baseUrl;

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
}

test.before(async () => {
  await demoStore.ensureSeeded();
  const app = createApp();
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(() => {
  server?.close();
});

test('Voice-to-Finance parses Asha tiffin example into ₹1,500 income, ₹600 expense, and ₹900 surplus', () => {
  const parsed = parseVoiceTranscript({
    transcript:
      'Aaj maine 15 tiffin beche, 1500 rupaye aaye aur 600 rupaye ka saman kharida.',
    language: 'hi',
  });

  assert.equal(parsed.drafts.length, 2);
  assert.equal(parsed.drafts[0].type, 'income');
  assert.equal(parsed.drafts[0].amount, 1500);
  assert.equal(parsed.drafts[0].category, 'sales');
  assert.equal(parsed.drafts[1].type, 'expense');
  assert.equal(parsed.drafts[1].amount, 600);
  assert.equal(parsed.drafts[1].category, 'stock_materials');
  assert.equal(parsed.summary.totalProposedIncome, 1500);
  assert.equal(parsed.summary.totalProposedExpense, 600);
  assert.equal(parsed.summary.calculatedCashSurplus, 900);
  assert.equal(parsed.needsConfirmation, true);
});

test('Voice-to-Finance flags ambiguous speech inputs (kal date, multiple amounts, missing rupee amount)', () => {
  const ambiguous = parseVoiceTranscript({
    transcript: 'Kal I bought 500 or 700 rupees vegetables',
    language: 'en',
  });
  assert.ok(ambiguous.warnings.length >= 2);
  assert.equal(ambiguous.drafts[0].needsConfirmation, true);

  const missingMoney = parseVoiceTranscript({
    transcript: 'Aaj maine 15 tiffin beche',
    language: 'hi',
  });
  assert.equal(missingMoney.drafts[0].amount, '');
  assert.equal(missingMoney.drafts[0].needsConfirmation, true);
});

test('Business Digital Twin computes Optimistic, Expected, Conservative and detects non-recovery', () => {
  const sim = calculateBusinessTwinSimulation({
    currentMonthlyRevenue: 40000,
    variableExpenses: 20000,
    fixedExpenses: 12000,
    extraInvestment: 30000,
    additionalMonthlyCosts: 2000,
    expectedSalesChangePercent: 15,
    forecastMonths: 6,
    optimisticDeltaPercent: 15,
    conservativeDeltaPercent: 15,
  });

  assert.equal(sim.scenarios.optimistic.monthlySeries.length, 6);
  assert.ok(
    sim.scenarios.optimistic.projectedMonthlyNetCashFlow >
      sim.scenarios.expected.projectedMonthlyNetCashFlow
  );
  assert.ok(
    sim.scenarios.expected.projectedMonthlyNetCashFlow >
      sim.scenarios.conservative.projectedMonthlyNetCashFlow
  );
  // In conservative (0% sales growth, +2000 monthly costs), incremental net cash flow is negative -> not recovered
  assert.equal(sim.scenarios.conservative.investmentRecovered, false);
  assert.equal(sim.scenarios.conservative.breakEvenMonthInHorizon, null);

  assert.throws(() =>
    calculateBusinessTwinSimulation({
      currentMonthlyRevenue: -100,
      variableExpenses: 1000,
      fixedExpenses: 1000,
    })
  );
});

test('Loan Document Decoder extracts KFS fields, flags missing APR / inconsistent EMI, and masks PII', () => {
  const clean = analyzeLoanDocumentText({
    text: SAMPLE_KFS_DOCUMENTS[0].text,
    language: 'en',
  });
  const principalField = clean.fields.find((f) => f.key === 'principal');
  const aprField = clean.fields.find((f) => f.key === 'statedApr');
  assert.equal(principalField.numericValue, 50000);
  assert.equal(aprField.numericValue, 13.85);
  assert.ok(clean.disclaimer.includes('Verify all details against the original lender document'));

  const inconsistent = analyzeLoanDocumentText({
    text: SAMPLE_KFS_DOCUMENTS[1].text,
    language: 'en',
  });
  const missingApr = inconsistent.fields.find((f) => f.key === 'statedApr');
  assert.equal(missingApr.displayValue, 'Not found in uploaded document.');
  assert.ok(inconsistent.inconsistencyFlags.some((f) => f.includes('Apparent EMI difference')));
  assert.ok(inconsistent.inconsistencyFlags.some((f) => f.includes('APR was not found')));

  const masked = maskSensitiveDetails('PAN ABCDE1234F Phone 9876543210 ID 1234 5678 9012');
  assert.ok(masked.includes('[MASKED-PAN]'));
  assert.ok(masked.includes('[MASKED-PHONE]'));
  assert.ok(masked.includes('[MASKED-12DIGIT-ID]'));

  const badPdf = validateUploadedFileSignature(Buffer.from('not a pdf'), 'application/pdf', 'fake.pdf');
  assert.equal(badPdf.valid, false);
});

test('Fraud Shield detects warning patterns and categorizes neutral text accurately', async () => {
  const risky = await analyzeSuspiciousMessage({
    message:
      '100% guaranteed loan approval! Pay Rs 1,500 processing fee before disbursal within 30 minutes at https://bit.ly/fake-link and share OTP.',
  });
  assert.equal(risky.riskCategory, 'Multiple warning signs');
  assert.ok(risky.triggeredWarnings.some((w) => w.id === 'advance_fee'));
  assert.ok(risky.triggeredWarnings.some((w) => w.id === 'otp_pin_request'));
  assert.ok(risky.triggeredWarnings.some((w) => w.id === 'suspicious_link'));

  const clean = await analyzeSuspiciousMessage({
    message: 'Reminder: SHG monthly bookkeeping meeting is tomorrow at 11 AM in Pune.',
  });
  assert.equal(clean.riskCategory, 'No obvious warning sign detected');
});

test('New API endpoints enforce auth, validation, ownership, and opt-in fraud persistence', async () => {
  // Unauthenticated calls rejected
  const unauthVoice = await fetch(`${baseUrl}/voice/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript: '1500 rupees sale' }),
  });
  assert.equal(unauthVoice.status, 401);

  // Login as demo entrepreneur Asha
  const loginRes = await fetch(`${baseUrl}/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'entrepreneur' }),
  });
  const cookie = extractCookie(loginRes);

  // Save Business Digital Twin scenario and verify retrieval + deletion
  const saveTwin = await fetch(`${baseUrl}/business-twin/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      title: 'Test Mixer Investment',
      currentMonthlyRevenue: 45000,
      variableExpenses: 20000,
      fixedExpenses: 10000,
      extraInvestment: 30000,
      additionalMonthlyCosts: 1000,
      expectedSalesChangePercent: 20,
      forecastMonths: 6,
    }),
  });
  assert.equal(saveTwin.status, 201);
  const { scenario } = await saveTwin.json();

  // Register second user and confirm ownership check prevents deleting Asha's Twin scenario
  const regOther = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Other User',
      email: 'other.twin@example.com',
      password: 'Password123!',
    }),
  });
  const otherCookie = extractCookie(regOther);

  const crossDelete = await fetch(`${baseUrl}/business-twin/scenarios/${scenario._id}`, {
    method: 'DELETE',
    headers: { Cookie: otherCookie },
  });
  assert.equal(crossDelete.status, 404);

  // Fraud Shield does NOT persist when saveOptIn is false
  const fraudNoSave = await fetch(`${baseUrl}/fraud-shield/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: otherCookie },
    body: JSON.stringify({
      message: 'Pay Rs 999 upfront before disbursal and send OTP now.',
      saveOptIn: false,
    }),
  });
  assert.equal(fraudNoSave.status, 200);
  const noSaveJson = await fraudNoSave.json();
  assert.equal(noSaveJson.persisted, false);

  const savedList = await fetch(`${baseUrl}/fraud-shield/saved`, {
    headers: { Cookie: otherCookie },
  });
  const savedListJson = await savedList.json();
  assert.equal(savedListJson.reports.length, 0);

  // Loan decoder text analysis endpoint
  const decodeRes = await fetch(`${baseUrl}/loan-decoder/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      text: SAMPLE_KFS_DOCUMENTS[1].text,
      language: 'en',
    }),
  });
  assert.equal(decodeRes.status, 200);
  const decodeJson = await decodeRes.json();
  assert.ok(decodeJson.analysis.fields.length >= 9);

  // Loan decoder follow-up Q&A grounded in extracted fields
  const askRes = await fetch(`${baseUrl}/loan-decoder/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      question: 'What are the late payment charges?',
      language: 'en',
      analysis: {
        fields: decodeJson.analysis.fields,
        inconsistencyFlags: decodeJson.analysis.inconsistencyFlags,
      },
    }),
  });
  assert.equal(askRes.status, 200);
  const askJson = await askRes.json();
  assert.ok(askJson.answer.includes('Late-Payment Charges'));
});

test('Financial Decision Twin calculates Best/Normal/Worst ₹2,00,000 loan scenarios deterministically', () => {
  const sim = calculateLoanDecisionTwin({
    loanAmount: 200000,
    interestRate: 14,
    loanDurationMonths: 24,
    currentMonthlyIncome: 68000,
    monthlyOperatingExpenses: 42000,
    existingCommitments: 4000,
    expectedIncomeImpactPercent: 12,
    bestCaseDeltaPercent: 15,
    worstCaseDeltaPercent: 25,
  });

  assert.equal(sim.inputs.loanAmount, 200000);
  assert.ok(sim.loanSummary.estimatedEmi > 9500 && sim.loanSummary.estimatedEmi < 9700);
  assert.ok(
    sim.scenarios.best.estimatedMonthlyCashFlow > sim.scenarios.normal.estimatedMonthlyCashFlow
  );
  assert.ok(
    sim.scenarios.normal.estimatedMonthlyCashFlow > sim.scenarios.worst.estimatedMonthlyCashFlow
  );
  assert.equal(sim.chartTimeline.length, 12);
  assert.ok(sim.seasonalResilience);
  assert.equal(sim.seasonalResilience.leanMonthsCount, 3);
  assert.ok(sim.seasonalResilience.recommendedEmergencyBuffer >= sim.loanSummary.estimatedEmi);

  assert.throws(() =>
    calculateLoanDecisionTwin({
      loanAmount: 200000,
      interestRate: 14,
      loanDurationMonths: 24,
      currentMonthlyIncome: -5000,
      monthlyOperatingExpenses: 10000,
    })
  );
});

test('HerRise 2.0 APIs: Loan Decision Twin + Community Savings (Samuh) + cross-user isolation', async () => {
  const loginRes = await fetch(`${baseUrl}/auth/demo-login`, { method: 'POST' });
  assert.equal(loginRes.status, 200);
  const ashaCookie = extractCookie(loginRes);

  // 1. Loan Decision Twin simulation + save
  const simLoanRes = await fetch(`${baseUrl}/business-twin/simulate-loan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({
      loanAmount: 200000,
      interestRate: 14,
      loanDurationMonths: 24,
      currentMonthlyIncome: 68000,
      monthlyOperatingExpenses: 42000,
      existingCommitments: 4000,
      expectedIncomeImpactPercent: 12,
      language: 'en',
    }),
  });
  assert.equal(simLoanRes.status, 200);
  const simLoanJson = await simLoanRes.json();
  assert.ok(simLoanJson.simulation.scenarios.normal.estimatedEmi > 0);
  assert.ok(simLoanJson.explanation.explanation.length > 20);

  const saveDecisionRes = await fetch(`${baseUrl}/business-twin/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({
      scenarioType: 'loan_decision',
      title: '₹2L Bakery Oven Loan Test',
      loanAmount: 200000,
      interestRate: 14,
      loanDurationMonths: 24,
      currentMonthlyIncome: 68000,
      monthlyOperatingExpenses: 42000,
      existingCommitments: 4000,
      expectedIncomeImpactPercent: 12,
    }),
  });
  assert.equal(saveDecisionRes.status, 201);

  // 2. Community Savings CRUD
  const listRes = await fetch(`${baseUrl}/community/groups`, {
    headers: { Cookie: ashaCookie },
  });
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.ok(listJson.groups.length >= 1);

  const createGroupRes = await fetch(`${baseUrl}/community/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({
      name: 'Naya Samuh Test Group',
      description: 'Test group',
      meetingFrequency: 'monthly',
      monthlyContributionAmount: 1500,
    }),
  });
  assert.equal(createGroupRes.status, 201);
  const { group } = await createGroupRes.json();

  const addMemberRes = await fetch(`${baseUrl}/community/groups/${group._id}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({ name: 'Kavita More', role: 'member', businessType: 'Tailoring' }),
  });
  assert.equal(addMemberRes.status, 201);
  const withMember = await addMemberRes.json();
  const memberId = withMember.group.members[0]._id;

  const contribRes = await fetch(`${baseUrl}/community/groups/${group._id}/contributions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({ memberId, amount: 3000, notes: 'Initial deposit' }),
  });
  assert.equal(contribRes.status, 201);
  const afterContrib = await contribRes.json();
  assert.equal(afterContrib.group.summary.totalContributions, 3000);

  const loanReqRes = await fetch(`${baseUrl}/community/groups/${group._id}/loans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({
      memberId,
      amount: 2000,
      purpose: 'Sewing machine motor',
      interestRate: 6,
      tenureMonths: 4,
    }),
  });
  assert.equal(loanReqRes.status, 201);
  const withLoan = await loanReqRes.json();
  const loanId = withLoan.group.loanRequests[0]._id;

  const repayRes = await fetch(`${baseUrl}/community/groups/${group._id}/loans/${loanId}/repay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: ashaCookie },
    body: JSON.stringify({ amount: 2000, notes: 'Full repayment' }),
  });
  assert.equal(repayRes.status, 200);
  const afterRepay = await repayRes.json();
  assert.equal(afterRepay.group.loanRequests[0].status, 'repaid');
  assert.equal(afterRepay.group.summary.outstandingLoans, 0);

  // Cross-user isolation check
  const regSecond = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Second Samuh User',
      email: 'samuh.other@example.com',
      password: 'Password123!',
    }),
  });
  const secondCookie = extractCookie(regSecond);

  const crossMemberRes = await fetch(`${baseUrl}/community/groups/${group._id}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: secondCookie },
    body: JSON.stringify({ name: 'Intruder', role: 'member' }),
  });
  assert.equal(crossMemberRes.status, 404);
});
