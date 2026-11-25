import { env } from '../config/env.js';
import { calculateEMI, roundDisplay } from '../utils/financialMath.js';

function ensurePdfDomPolyfills() {
  if (typeof globalThis.DOMMatrix === 'undefined') {
    globalThis.DOMMatrix = class DOMMatrix {
      constructor(init) {
        const vals = Array.isArray(init) && init.length >= 6 ? init : [1, 0, 0, 1, 0, 0];
        [this.a, this.b, this.c, this.d, this.e, this.f] = vals;
        this.m11 = this.a;
        this.m12 = this.b;
        this.m21 = this.c;
        this.m22 = this.d;
        this.m41 = this.e;
        this.m42 = this.f;
        this.is2D = true;
      }
      multiplySelf() {
        return this;
      }
      multiply() {
        return new globalThis.DOMMatrix();
      }
      translateSelf(tx = 0, ty = 0) {
        this.e += tx;
        this.f += ty;
        this.m41 = this.e;
        this.m42 = this.f;
        return this;
      }
      scaleSelf(sx = 1, sy = sx) {
        this.a *= sx;
        this.d *= sy;
        return this;
      }
      inverse() {
        return new globalThis.DOMMatrix();
      }
      transformPoint(p = { x: 0, y: 0 }) {
        return { x: p.x * this.a + p.y * this.c + this.e, y: p.x * this.b + p.y * this.d + this.f };
      }
    };
  }
  if (typeof globalThis.ImageData === 'undefined') {
    globalThis.ImageData = class ImageData {
      constructor(width = 1, height = 1) {
        this.width = width;
        this.height = height;
        this.data = new Uint8ClampedArray(width * height * 4);
      }
    };
  }
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class Path2D {};
  }
}

export const DECODER_DISCLAIMER =
  'AI-generated educational explanation. Verify all details against the original lender document.';

const NOT_FOUND = 'Not found in uploaded document.';

export const SAMPLE_KFS_DOCUMENTS = [
  {
    id: 'clean-kfs',
    title: 'Sample KFS A — Clear Micro-Enterprise Loan (Fictional)',
    description: 'Fictional sample Key Fact Statement with complete reducing-balance terms.',
    text: `KEY FACT STATEMENT (SAMPLE FICTIONAL DOCUMENT)
Lender: Demo Community Microfinance (Fictional Illustration)
Loan Principal / Sanctioned Amount: INR 50,000
Loan Tenure: 12 months
Interest Rate: 12% per annum (fixed annual nominal rate, monthly reducing balance)
APR (Annual Percentage Rate): 13.85%
Monthly EMI: INR 4,442
Processing Fee: INR 500 (one-time deducted upfront)
Total Scheduled Repayment: INR 53,309
Late Payment Charges: 2% per month on overdue installment amount after 7-day grace period.
Prepayment / Foreclosure Terms: Nil prepayment penalty after 3 months with 15 days written notice.`,
  },
  {
    id: 'inconsistent-kfs',
    title: 'Sample KFS B — Inconsistent Terms Demo (Fictional)',
    description:
      'Fictional sample document where quoted EMI and missing APR require careful manual checking.',
    text: `LOAN OFFER SUMMARY (FICTIONAL TRAINING SAMPLE)
Sanctioned Loan Principal: Rs. 50,000
Loan Tenure: 12 months
Interest Rate: 12% p.a.
Monthly EMI: Rs. 5,200
Processing Fee: Rs. 3,500 upfront before release
Total Repayment Amount: Rs. 62,400
Late Payment Charges: Rs. 500 per day of delay.
Prepayment Terms: Foreclosure not permitted during the first 10 months; 5% penalty thereafter.`,
  },
];

/**
 * Masks sensitive personal identifiers (Aadhaar-like 12-digit numbers, PAN-like codes,
 * long bank account numbers, phone numbers) in displayed document excerpts.
 */
export function maskSensitiveDetails(text = '') {
  return String(text)
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[MASKED-PAN]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[MASKED-12DIGIT-ID]')
    .replace(/\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '[MASKED-PHONE]')
    .replace(/\b\d{10,18}\b/g, '[MASKED-ACCOUNT]');
}

export function validateUploadedFileSignature(buffer, mimetype, originalname = '') {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }
  const lowerName = originalname.toLowerCase();
  const isPdfHeader = buffer.subarray(0, 4).toString('ascii') === '%PDF';
  const isJpgHeader = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPngHeader =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;

  if (mimetype === 'application/pdf' || lowerName.endsWith('.pdf')) {
    if (!isPdfHeader) {
      return { valid: false, error: 'File extension/type is PDF, but valid PDF signature was not found.' };
    }
    return { valid: true, kind: 'pdf' };
  }

  if (
    ['image/jpeg', 'image/jpg', 'image/png'].includes(mimetype) ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png')
  ) {
    if (!isJpgHeader && !isPngHeader) {
      return { valid: false, error: 'Uploaded image is not a valid JPG or PNG file.' };
    }
    return { valid: true, kind: 'image' };
  }

  return {
    valid: false,
    error: 'Unsupported file format. Upload a PDF document or JPG/PNG image.',
  };
}

export async function extractTextFromUploadedFile(file) {
  const sig = validateUploadedFileSignature(file.buffer, file.mimetype, file.originalname);
  if (!sig.valid) {
    const err = new Error(sig.error);
    err.statusCode = 400;
    throw err;
  }

  if (sig.kind === 'image') {
    if (!env.ocrApiKey) {
      return {
        textExtracted: false,
        ocrRequired: true,
        ocrConfigured: false,
        message:
          'Image uploaded, but scanned image text could not be read automatically because no OCR provider is configured on this server. Please upload a text-based PDF or paste the document text directly.',
        pages: [],
        fullText: '',
      };
    }
    // Placeholder notice if someone provides an unrecognized OCR key without provider integration
    return {
      textExtracted: false,
      ocrRequired: true,
      ocrConfigured: true,
      message:
        'OCR provider integration is not active in this prototype build. Please upload a text-based PDF or paste the text directly.',
      pages: [],
      fullText: '',
    };
  }

  ensurePdfDomPolyfills();
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: file.buffer });
  try {
    const result = await parser.getText();
    const pages = (result.pages || []).map((p) => ({
      num: p.num,
      text: (p.text || '').trim(),
    }));
    const fullText = (result.text || pages.map((p) => p.text).join('\n')).trim();

    if (!fullText || fullText.length < 15) {
      return {
        textExtracted: false,
        ocrRequired: true,
        ocrConfigured: Boolean(env.ocrApiKey),
        message:
          'This PDF appears to be scanned (no selectable text layer). Scanned text could not be read because no OCR provider is active. Please upload a digital PDF or paste the text manually.',
        pages: [],
        fullText: '',
      };
    }

    return {
      textExtracted: true,
      ocrRequired: false,
      ocrConfigured: Boolean(env.ocrApiKey),
      pages,
      fullText,
    };
  } finally {
    await parser.destroy().catch(() => {});
  }
}

function findMatchInPages(pages, regex) {
  for (const page of pages) {
    const lines = page.text.split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(regex);
      if (m) {
        return {
          match: m,
          excerpt: maskSensitiveDetails(line.trim()),
          pageNumber: page.num,
        };
      }
    }
  }
  return null;
}

function parseMoney(str) {
  if (!str) return null;
  const num = Number(String(str).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : null;
}

function buildLocalizedTermExplanations(language = 'en') {
  if (language === 'hi') {
    return [
      {
        term: 'मूलधन (Principal)',
        explanation: 'वह वास्तविक राशि जो आप उधार लेती हैं—ब्याज जोड़ने से पहले।',
      },
      {
        term: 'वार्षिक ब्याज दर बनाम APR',
        explanation:
          'नाममात्र ब्याज दर केवल मूलधन पर ब्याज बताती है, जबकि APR में प्रोसेसिंग फीस और अन्य अनिवार्य शुल्क भी शामिल होते हैं।',
      },
      {
        term: 'प्रोसेसिंग फीस और पूर्व-भुगतान शुल्क',
        explanation:
          'यदि प्रोसेसिंग फीस लोन से पहले काटी जाती है, तो हाथ में आने वाली राशि कम हो सकती है। समय से पहले लोन बंद करने पर जुर्माना हो सकता है।',
      },
    ];
  }
  if (language === 'mr') {
    return [
      {
        term: 'मुद्दल (Principal)',
        explanation: 'व्याज जोडण्यापूर्वी तुम्ही घेतलेली मूळ कर्जाची रक्कम.',
      },
      {
        term: 'व्याजदर आणि APR मधील फरक',
        explanation:
          'वार्षिक व्याजदर फक्त व्याज दाखवतो, तर APR मध्ये प्रोसेसिंग फी आणि इतर अनिवार्य शुल्कांचा समावेश असतो.',
      },
      {
        term: 'प्रोसेसिंग फी आणि प्रीपेमेंट नियम',
        explanation:
          'प्रोसेसिंग फी आधी कापली गेल्यास हातात कमी रक्कम मिळू शकते. वेळेपूर्वी कर्ज बंद करताना शुल्क लागू शकते का ते तपासा.',
      },
    ];
  }
  return [
    {
      term: 'Principal / Sanctioned Amount',
      explanation: 'The base loan amount agreed before interest is added.',
    },
    {
      term: 'Interest Rate vs. APR',
      explanation:
        'Nominal interest rate reflects only the interest charged on principal, while APR (Annual Percentage Rate) reflects the broader annualized borrowing cost including mandatory fees.',
    },
    {
      term: 'Processing Fee & Prepayment Terms',
      explanation:
        'An upfront fee reduces net cash received (or adds to cost). Prepayment terms explain whether closing the loan early triggers an extra penalty.',
    },
    {
      term: 'Late Payment Charges',
      explanation:
        'Extra penalties charged if an installment is missed or delayed past the grace period.',
    },
  ];
}

/**
 * Parses extracted PDF/text loan document into grounded fields, source excerpts,
 * missing-field indicators, and apparent arithmetic/term discrepancy checks.
 */
export function analyzeLoanDocumentText({ text, pages = null, language = 'en' }) {
  const normalizedPages =
    Array.isArray(pages) && pages.length > 0
      ? pages
      : [{ num: 1, text: String(text || '') }];

  const principalHit = findMatchInPages(
    normalizedPages,
    /(?:loan\s*principal|sanctioned\s*amount|principal(?:\s*amount)?|loan\s*amount)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  const tenureHit = findMatchInPages(
    normalizedPages,
    /(?:loan\s*tenure|tenure|repayment\s*period|duration)\s*[:\-]?\s*(\d{1,3})\s*(months?|mos\.?|years?|yrs?)/i
  );
  const rateHit = findMatchInPages(
    normalizedPages,
    /(?:interest\s*rate|rate\s*of\s*interest|nominal\s*rate)\s*[:\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*%/i
  );
  const aprHit = findMatchInPages(
    normalizedPages,
    /(?:apr|annual\s*percentage\s*rate)\s*(?:\([^)]*\))?\s*[:\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*%/i
  );
  const emiHit = findMatchInPages(
    normalizedPages,
    /(?:monthly\s*emi|emi|equated\s*monthly\s*installment|installment)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  const feeHit = findMatchInPages(
    normalizedPages,
    /(?:processing\s*fee|processing\s*charges?|upfront\s*fee)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  const lateHit = findMatchInPages(
    normalizedPages,
    /(?:late\s*payment\s*(?:charges?|fee|penalty)|overdue\s*charges?|penal\s*interest)\s*[:\-]?\s*(.+)/i
  );
  const prepayHit = findMatchInPages(
    normalizedPages,
    /(?:prepayment|foreclosure)\s*(?:terms|charges?|penalty)?\s*[:\-]?\s*(.+)/i
  );
  const totalHit = findMatchInPages(
    normalizedPages,
    /(?:total\s*(?:scheduled\s*)?repayment(?:\s*amount)?|total\s*amount\s*payable)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );

  const principalVal = parseMoney(principalHit?.match?.[1]);
  let tenureMonthsVal = tenureHit ? Number(tenureHit.match[1]) : null;
  if (tenureMonthsVal && /year|yr/i.test(tenureHit.match[2])) {
    tenureMonthsVal *= 12;
  }
  const rateVal = rateHit ? Number(rateHit.match[1]) : null;
  const aprVal = aprHit ? Number(aprHit.match[1]) : null;
  const emiVal = parseMoney(emiHit?.match?.[1]);
  const feeVal = parseMoney(feeHit?.match?.[1]);
  const totalVal = parseMoney(totalHit?.match?.[1]);

  const makeField = (key, label, value, displayValue, hit) => ({
    key,
    label,
    found: value !== null && value !== undefined && value !== '',
    numericValue: typeof value === 'number' ? value : null,
    displayValue:
      value !== null && value !== undefined && value !== '' ? displayValue : NOT_FOUND,
    sourceExcerpt: hit ? hit.excerpt : NOT_FOUND,
    pageNumber: hit ? hit.pageNumber : null,
  });

  const fields = [
    makeField(
      'principal',
      'Loan Principal',
      principalVal,
      principalVal !== null ? `₹${Math.round(principalVal).toLocaleString('en-IN')}` : null,
      principalHit
    ),
    makeField(
      'tenureMonths',
      'Loan Tenure',
      tenureMonthsVal,
      tenureMonthsVal !== null ? `${tenureMonthsVal} months` : null,
      tenureHit
    ),
    makeField(
      'interestRate',
      'Stated Interest Rate',
      rateVal,
      rateVal !== null ? `${rateVal}% p.a.` : null,
      rateHit
    ),
    makeField(
      'statedApr',
      'Stated APR',
      aprVal,
      aprVal !== null ? `${aprVal}%` : null,
      aprHit
    ),
    makeField(
      'emi',
      'Monthly EMI',
      emiVal,
      emiVal !== null ? `₹${Math.round(emiVal).toLocaleString('en-IN')}` : null,
      emiHit
    ),
    makeField(
      'processingFees',
      'Processing Fees',
      feeVal,
      feeVal !== null ? `₹${Math.round(feeVal).toLocaleString('en-IN')}` : null,
      feeHit
    ),
    makeField(
      'latePaymentCharges',
      'Late-Payment Charges',
      lateHit?.match?.[1]?.trim() || null,
      lateHit?.match?.[1]?.trim() || null,
      lateHit
    ),
    makeField(
      'prepaymentTerms',
      'Prepayment / Foreclosure Terms',
      prepayHit?.match?.[1]?.trim() || null,
      prepayHit?.match?.[1]?.trim() || null,
      prepayHit
    ),
    makeField(
      'totalRepayment',
      'Total Repayment',
      totalVal,
      totalVal !== null ? `₹${Math.round(totalVal).toLocaleString('en-IN')}` : null,
      totalHit
    ),
  ];

  // Apparent discrepancy checks (educational flags for manual review — never claims fraud/illegality)
  const flags = [];
  let calculatedIllustration = null;

  if (principalVal && rateVal !== null && tenureMonthsVal) {
    try {
      calculatedIllustration = calculateEMI({
        principal: principalVal,
        annualRate: rateVal,
        tenureMonths: tenureMonthsVal,
        processingFee: feeVal || 0,
      });

      if (emiVal !== null) {
        const diff = Math.abs(emiVal - calculatedIllustration.monthlyEmi);
        if (diff > Math.max(25, calculatedIllustration.monthlyEmi * 0.02)) {
          flags.push(
            `Apparent EMI difference for manual review: The document states an EMI of ₹${roundDisplay(
              emiVal
            ).toLocaleString('en-IN')}, while a monthly reducing-balance calculation on ₹${roundDisplay(
              principalVal
            ).toLocaleString('en-IN')} at ${rateVal}% for ${tenureMonthsVal} months gives ~₹${calculatedIllustration.monthlyEmi.toLocaleString(
              'en-IN'
            )}. Ask the lender whether a flat rate, insurance add-on, or different compounding rule was used.`
          );
        }
      }

      if (totalVal !== null && emiVal !== null) {
        const emiSum = emiVal * tenureMonthsVal;
        if (Math.abs(totalVal - emiSum) > Math.max(50, emiSum * 0.02)) {
          flags.push(
            `Apparent total repayment mismatch for manual review: Stated EMI × ${tenureMonthsVal} months equals ₹${roundDisplay(
              emiSum
            ).toLocaleString('en-IN')}, whereas the stated total repayment is ₹${roundDisplay(
              totalVal
            ).toLocaleString('en-IN')}. Verify what fees or adjustments are included.`
          );
        }
      }
    } catch {
      // ignore invalid numbers
    }
  }

  if (aprVal === null) {
    flags.push(
      'APR was not found in the uploaded text. Ask the lender for the official Key Facts Statement (KFS) showing the all-in Annual Percentage Rate (APR).'
    );
  }

  if (feeVal !== null && principalVal && feeVal / principalVal > 0.04) {
    flags.push(
      `High upfront fee notice for review: The stated processing fee (₹${roundDisplay(
        feeVal
      ).toLocaleString('en-IN')}) is ${Math.round(
        (feeVal / principalVal) * 1000
      ) / 10}% of the principal. Confirm whether it is deducted before disbursement.`
    );
  }

  return {
    disclaimer: DECODER_DISCLAIMER,
    language,
    fields,
    confirmedDefaults: {
      principal: principalVal || 50000,
      annualRate: rateVal ?? 12,
      tenureMonths: tenureMonthsVal || 12,
      processingFee: feeVal || 0,
      documentEmi: emiVal,
    },
    calculatedIllustration,
    inconsistencyFlags: flags,
    termExplanations: buildLocalizedTermExplanations(language),
    beforeSigningChecklist: [
      'Confirm whether the interest rate is reducing balance or flat rate.',
      'Ask for the written Key Facts Statement (KFS) with APR and all fees.',
      'Check if any processing fee or insurance is deducted before you receive the money.',
      'Verify exact late-payment penalties and whether early repayment is allowed without heavy charges.',
      'Test the EMI inside the Repayment Stress Simulator against a 20% drop in monthly sales.',
    ],
  };
}
