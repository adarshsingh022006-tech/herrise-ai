import { env } from '../config/env.js';

const INCOME_KEYWORDS = [
  'aaye',
  'aaya',
  'mila',
  'mile',
  'mili',
  'beche',
  'becha',
  'bechi',
  'bikri',
  'sale',
  'sales',
  'sold',
  'earned',
  'received',
  'income',
  'revenue',
  'order',
  'orders',
  'jama',
  'विक्री',
  'मिळाले',
  'आले',
  'विकले',
  'बेचे',
  'आए',
  'मिला',
  'कमाई',
  'बिक्री',
];

const EXPENSE_KEYWORDS = [
  'kharida',
  'kharidi',
  'kharide',
  'kharch',
  'kharcha',
  'diye',
  'diya',
  'spent',
  'paid',
  'bought',
  'purchase',
  'purchased',
  'expense',
  'cost',
  'bill',
  'rent',
  'kiraya',
  'खर्च',
  'खरीदा',
  'खरेदी',
  'दिए',
  'दिले',
  'लागले',
];

const CATEGORY_RULES = [
  {
    category: 'stock_materials',
    keywords: [
      'saman',
      'saaman',
      'material',
      'materials',
      'stock',
      'sabzi',
      'vegetable',
      'vegetables',
      'ration',
      'cloth',
      'fabric',
      'thread',
      'ingredients',
      'oil',
      'flour',
      'milk',
      'सामान',
      'कच्चा माल',
      'भाजी',
      'किराणा',
    ],
  },
  {
    category: 'rent',
    keywords: ['rent', 'kiraya', 'bhada', 'किराया', 'भाडे'],
  },
  {
    category: 'utilities',
    keywords: [
      'bijli',
      'electricity',
      'gas',
      'lpg',
      'cylinder',
      'water',
      'pani',
      'internet',
      'recharge',
      'बिल',
      'वीज',
      'गैस',
      'गॅस',
    ],
  },
  {
    category: 'transportation',
    keywords: [
      'petrol',
      'diesel',
      'auto',
      'bus',
      'travel',
      'delivery',
      'transport',
      'fuel',
      'rickshaw',
      'प्रवास',
      'पेट्रोल',
      'डिलीवरी',
    ],
  },
  {
    category: 'marketing',
    keywords: [
      'packaging',
      'box',
      'boxes',
      'container',
      'poster',
      'flyer',
      'pamphlet',
      'ad',
      'marketing',
      'प्रचार',
    ],
  },
  {
    category: 'salaries',
    keywords: [
      'salary',
      'wages',
      'helper',
      'staff',
      'worker',
      'pagaar',
      'pagar',
      'पगार',
      'मदतनीस',
      'वेतन',
    ],
  },
  {
    category: 'sales',
    keywords: [
      'tiffin',
      'tiffins',
      'order',
      'orders',
      'blouse',
      'stitching',
      'parlour',
      'facial',
      'mehendi',
      'sale',
      'sales',
      'beche',
      'bikri',
      'टिफिन',
      'विक्री',
      'बिक्री',
    ],
  },
];

function toIsoDate(offsetDays = 0, referenceDate = new Date()) {
  const d = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate() + offsetDays
    )
  );
  return d.toISOString().slice(0, 10);
}

function detectDateFromText(text, referenceDate = new Date()) {
  const lower = text.toLowerCase();
  if (/\b(today|aaj|आज)\b/i.test(lower)) {
    return { date: toIsoDate(0, referenceDate), ambiguous: false, dateReason: 'Detected today / aaj' };
  }
  if (/\b(yesterday|beeta kal|kal shaam|काल)\b/i.test(lower)) {
    return {
      date: toIsoDate(-1, referenceDate),
      ambiguous: false,
      dateReason: 'Detected yesterday',
    };
  }
  // In Hindi/Marathi, standalone "kal" can mean yesterday or tomorrow
  if (/\b(kal|कल)\b/i.test(lower)) {
    return {
      date: toIsoDate(-1, referenceDate),
      ambiguous: true,
      dateReason:
        '"Kal" can mean yesterday or tomorrow; defaulted to yesterday — please confirm the exact date.',
    };
  }
  // Explicit DD/MM/YYYY or YYYY-MM-DD
  const isoMatch = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    return { date: isoMatch[1], ambiguous: false, dateReason: 'Explicit ISO date' };
  }
  return { date: toIsoDate(0, referenceDate), ambiguous: false, dateReason: 'Defaulted to today' };
}

function detectCategory(clause, type) {
  const lower = clause.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      if (type === 'income' && rule.category !== 'sales' && rule.category !== 'misc') {
        continue;
      }
      return rule.category;
    }
  }
  return type === 'income' ? 'sales' : 'misc';
}

function detectType(clause) {
  const lower = clause.toLowerCase();
  const hasIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));
  const hasExpense = EXPENSE_KEYWORDS.some((kw) => lower.includes(kw));

  if (hasIncome && !hasExpense) return { type: 'income', uncertain: false };
  if (hasExpense && !hasIncome) return { type: 'expense', uncertain: false };
  if (hasIncome && hasExpense) {
    // Compare last occurrence index or priority
    return { type: 'expense', uncertain: true };
  }
  return { type: 'expense', uncertain: true };
}

function extractMoneyNumbers(clause) {
  const results = [];
  // Match currency-tagged or standalone numbers, capturing optional currency token or trailing unit word cleanly
  const regex =
    /(?:(rs\.?|inr|₹)\s*)?(\d[\d,]*(?:\.\d{1,2})?)(?:\s+(rupaye|rupees|rs\.?|inr|रुपये|रुपए|₹)\b)?(?:\s+([a-zA-Z\u0900-\u097F]+))?/gi;
  let match;
  while ((match = regex.exec(clause)) !== null) {
    const rawNum = Number(match[2].replace(/,/g, ''));
    if (!Number.isFinite(rawNum) || rawNum <= 0) continue;
    const hasCurrency = Boolean(match[1] || match[3]);
    const trailingWord = (match[4] || '').toLowerCase();
    const looksLikeUnitCount = [
      'tiffin',
      'tiffins',
      'piece',
      'pieces',
      'blouse',
      'blouses',
      'packet',
      'packets',
      'kg',
      'litre',
      'liter',
      'box',
      'boxes',
      'orders',
      'order',
      'plate',
      'plates',
      'items',
      'दिन',
      'टिफिन',
    ].includes(trailingWord);

    results.push({
      amount: rawNum,
      hasCurrency,
      looksLikeUnitCount,
      raw: match[0].trim(),
    });
  }
  return results;
}

function splitClauses(transcript) {
  // Split on Hindi/Marathi/English conjunctions and punctuation while preserving meaningful phrases
  return transcript
    .split(/(?:\s+(?:aur|and|ani|आणि|और|तथा|par|but)\s+|[,;।\n]+)/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Deterministic multilingual parser for English, Hindi, and Marathi bookkeeping utterances.
 * Always flags uncertain or ambiguous values for explicit user confirmation.
 */
export function parseVoiceTranscript({
  transcript,
  language = 'en',
  referenceDate = new Date(),
}) {
  const cleaned = String(transcript || '').trim();
  if (!cleaned) {
    throw new Error('Please provide spoken or typed text to parse.');
  }

  const dateInfo = detectDateFromText(cleaned, referenceDate);
  const rawClauses = splitClauses(cleaned);

  // Merge quantity-only leading clauses like "Aaj maine 15 tiffin beche" with the next clause "1500 rupaye aaye"
  const clauses = [];
  for (let i = 0; i < rawClauses.length; i += 1) {
    const cur = rawClauses[i];
    const nums = extractMoneyNumbers(cur);
    const onlyUnitCount =
      nums.length > 0 && nums.every((n) => n.looksLikeUnitCount && !n.hasCurrency);
    if (onlyUnitCount && i + 1 < rawClauses.length) {
      clauses.push(`${cur}, ${rawClauses[i + 1]}`);
      i += 1;
    } else {
      clauses.push(cur);
    }
  }

  const drafts = [];
  const warnings = [];

  if (dateInfo.ambiguous) {
    warnings.push(dateInfo.dateReason);
  }

  for (const clause of clauses) {
    const nums = extractMoneyNumbers(clause);
    const currencyNums = nums.filter((n) => !n.looksLikeUnitCount);
    const explicitCurrencyNums = currencyNums.filter((n) => n.hasCurrency);
    const hasRangeKeyword = /\b(ya|or|किंवा|या|approx|around|lagbhag)\b/i.test(clause);

    const candidateNums =
      !hasRangeKeyword && explicitCurrencyNums.length > 0
        ? explicitCurrencyNums
        : currencyNums;

    if (candidateNums.length === 0) {
      // Check if clause had a quantity without money (e.g. "15 tiffin beche" alone)
      if (nums.length > 0) {
        warnings.push(
          `Found "${clause}" without a clear ₹ amount. Please enter or confirm the rupee amount.`
        );
        const typeInfo = detectType(clause);
        drafts.push({
          tempId: `draft-${drafts.length + 1}`,
          date: dateInfo.date,
          type: typeInfo.type,
          amount: '',
          category: detectCategory(clause, typeInfo.type),
          notes: clause,
          needsConfirmation: true,
          confidenceNote: 'Missing ₹ amount — please confirm',
        });
      }
      continue;
    }

    // Detect "500 ya 700" / "500 or 700" ambiguous range
    const isRangeOrMultiple =
      candidateNums.length > 1 || /\b(ya|or|किंवा|या|approx|around|lagbhag)\b/i.test(clause);

    const chosenAmount = candidateNums[0].amount;
    const typeInfo = detectType(clause);
    const category = detectCategory(clause, typeInfo.type);
    const needsConfirmation =
      isRangeOrMultiple || typeInfo.uncertain || dateInfo.ambiguous || !candidateNums[0].hasCurrency;

    if (isRangeOrMultiple && candidateNums.length > 1) {
      warnings.push(
        `Multiple amounts detected in "${clause}" (${candidateNums
          .map((n) => `₹${n.amount}`)
          .join(', ')}). Please confirm the exact ₹ amount.`
      );
    } else if (typeInfo.uncertain) {
      warnings.push(
        `Could not tell with 100% certainty whether "${clause}" is income or expense. Please verify.`
      );
    }

    drafts.push({
      tempId: `draft-${drafts.length + 1}`,
      date: dateInfo.date,
      type: typeInfo.type,
      amount: chosenAmount,
      category,
      notes: clause.slice(0, 280),
      needsConfirmation,
      confidenceNote: needsConfirmation
        ? 'Needs quick review before saving'
        : 'Extracted clearly — ready for your confirmation',
    });
  }

  if (drafts.length === 0) {
    warnings.push(
      'No rupee amounts were detected automatically. You can fill in the transaction draft manually below.'
    );
    drafts.push({
      tempId: 'draft-1',
      date: dateInfo.date,
      type: 'income',
      amount: '',
      category: 'sales',
      notes: cleaned.slice(0, 280),
      needsConfirmation: true,
      confidenceNote: 'Please enter the exact ₹ amount and type',
    });
  }

  const totalProposedIncome = drafts
    .filter((d) => d.type === 'income' && Number(d.amount) > 0)
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const totalProposedExpense = drafts
    .filter((d) => d.type === 'expense' && Number(d.amount) > 0)
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const calculatedCashSurplus = totalProposedIncome - totalProposedExpense;

  return {
    transcript: cleaned,
    language,
    speechProviders: {
      browserSupportedHint: 'Browser Web Speech API (when permitted by user & supported by browser)',
      bhashiniConfigured: Boolean(env.bhashiniApiKey && env.bhashiniUserId),
      geminiRefinementAvailable: Boolean(env.geminiApiKey),
    },
    drafts,
    summary: {
      totalProposedIncome,
      totalProposedExpense,
      calculatedCashSurplus,
      surplusNote:
        'Calculated cash surplus reflects cash received minus cash spent for these entries. Cash surplus differs from formal accounting profit (which also accounts for depreciation, unpaid bills, or inventory valuation).',
    },
    needsConfirmation: true, // Always require user confirmation before saving
    warnings,
  };
}
