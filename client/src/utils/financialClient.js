export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function roundDisplay(value) {
  return Math.round(Number(value));
}

export function calculateEMILocal({
  principal,
  annualRate,
  tenureMonths,
  processingFee = 0,
}) {
  const P = Number(principal);
  const rate = Number(annualRate);
  const n = Math.trunc(Number(tenureMonths));
  const fee = Number(processingFee || 0);

  if (!Number.isFinite(P) || P <= 0 || !Number.isFinite(rate) || rate < 0 || !Number.isFinite(n) || n < 1 || fee < 0) {
    return null;
  }

  const r = rate / 12 / 100;
  const exactEmi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  let balance = P;
  let totalInterestExact = 0;
  let totalPrincipalExact = 0;
  const schedule = [];

  for (let month = 1; month <= n; month += 1) {
    const openingBalance = balance;
    const interestExact = r === 0 ? 0 : openingBalance * r;
    let principalExact = exactEmi - interestExact;
    let installmentExact = exactEmi;
    if (month === n) {
      principalExact = openingBalance;
      installmentExact = principalExact + interestExact;
    }
    const closingBalance = Math.max(0, openingBalance - principalExact);
    totalInterestExact += interestExact;
    totalPrincipalExact += principalExact;
    balance = closingBalance;

    schedule.push({
      month,
      openingBalance: round2(openingBalance),
      emi: round2(installmentExact),
      principalPaid: round2(principalExact),
      interestPaid: round2(interestExact),
      closingBalance: round2(closingBalance),
    });
  }

  const totalScheduled = totalPrincipalExact + totalInterestExact;
  const totalWithFee = totalScheduled + fee;

  return {
    inputs: { principal: round2(P), annualRate: round2(rate), tenureMonths: n, processingFee: round2(fee) },
    interestModel: 'Fixed annual nominal rate with monthly reducing balance',
    monthlyEmi: roundDisplay(exactEmi),
    monthlyEmiPrecise: round2(exactEmi),
    totalInterest: roundDisplay(totalInterestExact),
    totalScheduledRepayments: roundDisplay(totalScheduled),
    totalAmountWithFee: roundDisplay(totalWithFee),
    schedule,
    disclaimer:
      'Illustration only. Actual borrowing terms, fees, eligibility, lender disclosures, and approval may differ.',
  };
}
