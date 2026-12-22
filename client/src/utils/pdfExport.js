import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function pdfCurrency(val) {
  return `INR ${Math.round(Number(val) || 0).toLocaleString('en-IN')}`;
}

export function downloadFinancialPassportPDF(passport) {
  if (!passport) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  // Brand Header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 595, 86, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('Vyapaar AI — Self-Reported Financial Passport', 40, 40);
  doc.setFontSize(10);
  doc.text('AI-Powered Business & Financial Intelligence Platform | User-Controlled Summary', 40, 60);

  // Prominent Disclaimer Box
  doc.setFillColor(255, 241, 242);
  doc.setDrawColor(244, 63, 94);
  doc.roundedRect(40, 102, 515, 42, 6, 6, 'FD');
  doc.setTextColor(159, 18, 57);
  doc.setFontSize(9.5);
  doc.text(
    'IMPORTANT DISCLAIMER: This is a self-reported business planning report, not an official credit score,',
    52,
    119
  );
  doc.text('bank statement, verification certificate, or loan approval.', 52, 133);

  // Business Overview
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text('1. Business Overview & Data Provenance', 40, 170);

  autoTable(doc, {
    startY: 180,
    theme: 'grid',
    styles: { fontSize: 9.5, cellPadding: 6 },
    headStyles: { fillColor: [124, 58, 237] },
    head: [['Field', 'Details']],
    body: [
      ['Entrepreneur', passport.businessSnapshot?.displayName || '—'],
      ['Business Name', passport.businessSnapshot?.businessName || '—'],
      ['Location (City/State)', passport.businessSnapshot?.cityState || '—'],
      ['Report Period', passport.reportPeriodLabel || '—'],
      ['Data Provenance', passport.dataProvenance || 'Self-reported'],
      ['Generated On', new Date(passport.generatedAt || Date.now()).toLocaleDateString('en-IN')],
    ],
  });

  const afterOverviewY = doc.lastAutoTable.finalY + 20;
  doc.setFontSize(13);
  doc.text('2. Cash-Flow Summary & Record Indicators', 40, afterOverviewY);

  autoTable(doc, {
    startY: afterOverviewY + 10,
    theme: 'striped',
    styles: { fontSize: 9.5, cellPadding: 6 },
    headStyles: { fillColor: [16, 185, 129] },
    head: [['Metric', 'Value']],
    body: [
      ['Total Recorded Revenue', pdfCurrency(passport.metrics?.totalIncome)],
      ['Total Recorded Expenses', pdfCurrency(passport.metrics?.totalExpense)],
      ['Average Monthly Sales', pdfCurrency(passport.metrics?.avgMonthlyIncome)],
      ['Average Monthly Expenses', pdfCurrency(passport.metrics?.avgMonthlyExpense)],
      ['Average Monthly Net Surplus', pdfCurrency(passport.metrics?.avgMonthlySurplus)],
      ['Active Months (Last 6)', `${passport.metrics?.activeMonthsInLast6 || 0} / 6`],
      ['Record Completeness (Internal)', `${passport.metrics?.recordCompletenessIndicator || 0}% (not a credit score)`],
      ['Cash-Flow Variability', passport.metrics?.variabilityLabel || 'N/A'],
      ['Savings Goal Progress', `${passport.metrics?.savingsProgressPercent || 0}%`],
    ],
  });

  const afterMetricsY = doc.lastAutoTable.finalY + 20;
  if (passport.monthlySeries?.length) {
    doc.setFontSize(13);
    doc.text('3. Monthly Income vs Expense Trend', 40, afterMetricsY);

    autoTable(doc, {
      startY: afterMetricsY + 10,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 5 },
      headStyles: { fillColor: [109, 40, 217] },
      head: [['Month', 'Income', 'Expenses', 'Net Surplus', 'Entries']],
      body: passport.monthlySeries.map((m) => [
        m.month,
        pdfCurrency(m.income),
        pdfCurrency(m.expense),
        pdfCurrency(m.surplus),
        String(m.count),
      ]),
    });
  }

  const summaryY = (doc.lastAutoTable?.finalY || afterMetricsY) + 22;
  doc.setFontSize(12);
  doc.text('4. Plain-Language Planning Summary', 40, summaryY);
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const splitSummary = doc.splitTextToSize(passport.plainLanguageSummary || '', 515);
  doc.text(splitSummary, 40, summaryY + 16);

  doc.save(`Vyapaar-AI-Financial-Passport-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadAmortizationPDF(simulation) {
  if (!simulation) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 595, 76, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Vyapaar AI — Illustrative Loan & EMI Schedule', 40, 38);
  doc.setFontSize(9.5);
  doc.text(simulation.interestModel || 'Fixed annual nominal rate with monthly reducing balance', 40, 56);

  doc.setTextColor(159, 18, 57);
  doc.setFontSize(9.5);
  doc.text(
    'Illustration only. Actual borrowing terms, fees, eligibility, lender disclosures, and approval may differ.',
    40,
    98
  );

  autoTable(doc, {
    startY: 112,
    theme: 'grid',
    styles: { fontSize: 9.5, cellPadding: 5 },
    headStyles: { fillColor: [124, 58, 237] },
    head: [['Input / Output', 'Value']],
    body: [
      ['Principal', pdfCurrency(simulation.inputs.principal)],
      ['Annual Nominal Rate', `${simulation.inputs.annualRate}%`],
      ['Tenure', `${simulation.inputs.tenureMonths} months`],
      ['Processing Fee (Entered Separately)', pdfCurrency(simulation.inputs.processingFee)],
      ['Estimated Monthly EMI', pdfCurrency(simulation.monthlyEmi)],
      ['Total Interest', pdfCurrency(simulation.totalInterest)],
      ['Total Scheduled Repayments', pdfCurrency(simulation.totalScheduledRepayments)],
      ['Total Amount Including Fee', pdfCurrency(simulation.totalAmountWithFee)],
    ],
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 4 },
    headStyles: { fillColor: [16, 185, 129] },
    head: [['Month', 'Opening Balance', 'EMI', 'Principal', 'Interest', 'Closing Balance']],
    body: simulation.schedule.map((row) => [
      String(row.month),
      pdfCurrency(row.openingBalance),
      pdfCurrency(row.emi),
      pdfCurrency(row.principalPaid),
      pdfCurrency(row.interestPaid),
      pdfCurrency(row.closingBalance),
    ]),
  });

  doc.save(`Vyapaar-AI-EMI-Schedule-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadLoanDecoderSummaryPDF({ analysis, confirmedInputs, emiComparison }) {
  if (!analysis) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 595, 76, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('Vyapaar AI — Loan Document Decoder Summary', 40, 38);
  doc.setFontSize(9.5);
  doc.text(analysis.disclaimer || 'AI-generated educational explanation. Verify all details against the original lender document.', 40, 56);

  doc.setFillColor(255, 241, 242);
  doc.setDrawColor(244, 63, 94);
  doc.roundedRect(40, 90, 515, 34, 6, 6, 'FD');
  doc.setTextColor(159, 18, 57);
  doc.setFontSize(9.5);
  doc.text(
    analysis.disclaimer || 'AI-generated educational explanation. Verify all details against the original lender document.',
    52,
    111
  );

  autoTable(doc, {
    startY: 138,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [124, 58, 237] },
    head: [['Term / Field', 'Extracted Value', 'Source Excerpt (Masked)']],
    body: (analysis.fields || []).map((f) => [
      f.label,
      f.displayValue,
      f.pageNumber ? `[Page ${f.pageNumber}] ${f.sourceExcerpt}` : f.sourceExcerpt,
    ]),
  });

  if (emiComparison) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 16,
      theme: 'striped',
      styles: { fontSize: 9, cellPadding: 5 },
      headStyles: { fillColor: [16, 185, 129] },
      head: [['User-Confirmed Calculator Check', 'Value']],
      body: [
        ['Confirmed Principal', pdfCurrency(confirmedInputs.principal)],
        ['Confirmed Annual Rate', `${confirmedInputs.annualRate}%`],
        ['Confirmed Tenure', `${confirmedInputs.tenureMonths} months`],
        ['Calculated Reducing-Balance EMI', pdfCurrency(emiComparison.monthlyEmi)],
        ['Calculated Total Scheduled Repayment', pdfCurrency(emiComparison.totalScheduledRepayments)],
        ['Calculated Total Interest', pdfCurrency(emiComparison.totalInterest)],
      ],
    });
  }

  if (analysis.inconsistencyFlags?.length) {
    const startY = (doc.lastAutoTable?.finalY || 220) + 18;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text('Items Flagged for Manual Review:', 40, startY);
    doc.setFontSize(9);
    let y = startY + 16;
    for (const flag of analysis.inconsistencyFlags) {
      const lines = doc.splitTextToSize(`• ${flag}`, 515);
      doc.text(lines, 40, y);
      y += lines.length * 12 + 4;
    }
  }

  doc.save(`Vyapaar-AI-Loan-Document-Summary-${new Date().toISOString().slice(0, 10)}.pdf`);
}
