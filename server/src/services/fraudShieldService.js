import { env } from '../config/env.js';

const WARNING_RULES = [
  {
    id: 'advance_fee',
    title: 'Upfront / Advance Fee Before Disbursal',
    severity: 'high',
    patterns: [
      /(?:pay|send|transfer|deposit)\s+(?:rs\.?|inr|₹)?\s*\d+[^.!\n]{0,40}(?:before\s+(?:disbursal|disbursement|release)|first|upfront|processing\s*fee|registration\s*fee|insurance\s*fee)/i,
      /(?:processing\s*fee|file\s*charge|registration\s*charge|gst\s*fee)\s*(?:of|:)?\s*(?:rs\.?|inr|₹)?\s*\d+[^.!\n]{0,30}(?:now|upfront|before|via\s+upi)/i,
    ],
    why: 'Legitimate regulated lenders typically deduct disclosed fees transparently per official Key Facts Statements rather than demanding urgent personal UPI transfers before releasing a loan.',
  },
  {
    id: 'otp_pin_request',
    title: 'Request for OTP, PIN, Password, or CVV',
    severity: 'high',
    patterns: [
      /\b(?:share|send|enter|tell|confirm|provide)\b[^.!\n]{0,35}\b(?:otp|upi\s*pin|atm\s*pin|mpin|cvv|password|passcode)\b/i,
      /\b(?:otp|upi\s*pin|mpin|cvv)\b[^.!\n]{0,35}\b(?:required|verify|verification|immediately|fast)\b/i,
    ],
    why: 'No genuine bank, lender, or government officer ever needs your OTP, UPI PIN, ATM PIN, or account password to verify or credit funds.',
  },
  {
    id: 'urgent_deadline',
    title: 'Artificial Urgency or Threatening Deadline',
    severity: 'medium',
    patterns: [
      /\b(?:within\s+\d+\s*(?:min|mins|minutes|hour|hours)|expires?\s+today|last\s+chance|urgent|immediately|act\s+now|account\s+(?:will\s+be\s+)?(?:blocked|suspended|frozen))\b/i,
    ],
    why: 'Scam messages often create panic or short countdowns so you act before checking with a family member or official customer care.',
  },
  {
    id: 'unrealistic_guarantee',
    title: 'Unrealistic "Guaranteed Approval" or Zero-Check Claim',
    severity: 'high',
    patterns: [
      /\b(?:100%\s*guaranteed|guaranteed\s+(?:loan\s+)?approval|instant\s+approval\s+without\s+documents|no\s+documents\s+(?:needed|required)|0%\s*interest\s+instant)\b/i,
    ],
    why: 'Genuine lenders perform standard eligibility and documentation checks and never promise 100% guaranteed approval to everyone via chat.',
  },
  {
    id: 'suspicious_link',
    title: 'Shortened or Unverified Payment/Verification Link',
    severity: 'medium',
    patterns: [
      /https?:\/\/(?:bit\.ly|tinyurl\.com|cutt\.ly|t\.co|rb\.gy|shorturl\.at|is\.gd)\/\S+/i,
      /\b(?:bit\.ly|tinyurl\.com|cutt\.ly)\/\S+/i,
      /https?:\/\/[^\s]*(?:kyc-update|instant-mudra|loan-verify|upi-claim)[^\s]*/i,
    ],
    why: 'Shortened URLs hide the real destination website. Official Indian government portals end in .gov.in or .nic.in. (HerRise AI never visits or fetches pasted links.)',
  },
  {
    id: 'impersonation',
    title: 'Possible Authority / Official Scheme Impersonation Pattern',
    severity: 'high',
    patterns: [
      /\b(?:rbi\s*(?:officer|department|clearance)|pm\s*mudra\s*(?:agent|whatsapp|approval)|bank\s*manager\s*(?:calling|whatsapp)|government\s*subsidy\s*release\s*fee)\b/i,
    ],
    why: 'Impersonators sometimes use official-sounding titles or scheme names in private messages to ask for fees or personal codes. Verify directly on official .gov.in portals or branch offices.',
  },
  {
    id: 'remote_access',
    title: 'Pressure to Install Screen-Sharing or Remote Access App',
    severity: 'high',
    patterns: [
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|share\s*your\s*screen)\b/i,
    ],
    why: 'Remote screen-sharing apps let strangers view OTPs and banking apps on your phone.',
  },
];

export const TRAINING_SCAM_EXAMPLES = [
  {
    id: 'fictional-advance-fee',
    title: 'Fictional Example 1: Upfront Fee + Urgent WhatsApp Link',
    isFictional: true,
    expectedCategory: 'Multiple warning signs',
    message:
      'CONGRATULATIONS! Your Rs 2,00,000 business loan is 100% guaranteed approval without documents. Pay Rs 1,499 processing fee via UPI within 30 minutes before disbursal at https://bit.ly/demo-not-real and send OTP for verification.',
    takeaway:
      'Combines unrealistic guaranteed approval, upfront fee before disbursal, artificial 30-minute urgency, shortened link, and OTP request.',
  },
  {
    id: 'fictional-kyc-panic',
    title: 'Fictional Example 2: Account Block Panic & Screen Share',
    isFictional: true,
    expectedCategory: 'Multiple warning signs',
    message:
      'URGENT: Your business account will be blocked today. Bank manager WhatsApp helpdesk requires AnyDesk screen share and your UPI PIN to verify KYC immediately.',
    takeaway:
      'Uses fake account-block panic, asks for remote screen sharing (AnyDesk), and requests UPI PIN.',
  },
  {
    id: 'fictional-neutral-note',
    title: 'Fictional Example 3: Normal Appointment Reminder (No Obvious Warning Signs)',
    isFictional: true,
    expectedCategory: 'No obvious warning sign detected',
    message:
      'Hello Asha, reminder for your community SHG bookkeeping workshop tomorrow at 11:00 AM at the Pune centre. Please bring your written sales notebook.',
    takeaway:
      'Contains no upfront payment demand, no OTP/PIN ask, and no suspicious links—though you should still verify unfamiliar senders independently.',
  },
];

export async function analyzeSuspiciousMessage({
  message,
  offerDetails = '',
  language = 'en',
  aiExternalConsent = false,
}) {
  // Never fetch, execute, or click any links inside text; inspect purely as static text
  const combinedText = [message, offerDetails].filter(Boolean).join('\n').trim();
  if (!combinedText || combinedText.length < 5) {
    throw new Error('Please paste a message or offer details to screen.');
  }

  const triggeredWarnings = [];

  for (const rule of WARNING_RULES) {
    let matchedExcerpt = null;
    for (const pattern of rule.patterns) {
      const m = combinedText.match(pattern);
      if (m) {
        matchedExcerpt = m[0];
        break;
      }
    }
    if (matchedExcerpt) {
      triggeredWarnings.push({
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        excerpt: matchedExcerpt,
        why: rule.why,
      });
    }
  }

  let riskCategory = 'No obvious warning sign detected';
  if (triggeredWarnings.length >= 2 || triggeredWarnings.some((w) => w.severity === 'high' && triggeredWarnings.length >= 2)) {
    riskCategory = 'Multiple warning signs';
  } else if (triggeredWarnings.length === 1) {
    riskCategory = 'Some warning signs';
  }

  let educationalExplanation =
    triggeredWarnings.length === 0
      ? 'No obvious warning sign from our educational checklist was matched in this text. Remember: absence of automated warning signs is NOT a guarantee of safety—always verify unknown callers, links, or offers through official channels.'
      : `Detected ${triggeredWarnings.length} potential warning pattern(s) commonly seen in financial scams. Review each highlighted phrase carefully before taking any action.`;

  if (env.geminiApiKey && aiExternalConsent) {
    try {
      const prompt = [
        `Provide a brief educational safety explanation in ${
          language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'
        } for a micro-entrepreneur reviewing a suspicious message.`,
        'Rules: Do NOT accuse any real named company or person. Do NOT tell the user to visit links. Explain strictly as educational risk awareness.',
        `Category: ${riskCategory}`,
        `Triggered checks: ${triggeredWarnings.map((w) => w.title).join(', ') || 'None'}`,
      ].join('\n');
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        env.geminiModel
      )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 250 },
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const txt = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt?.trim()) educationalExplanation = txt.trim();
      }
    } catch {
      // keep deterministic explanation
    }
  }

  return {
    analyzedText: combinedText,
    riskCategory,
    categoryDisclaimer:
      'Educational screening category only — NOT a guarantee of safety or a legal determination of fraud.',
    triggeredWarnings,
    educationalExplanation,
    safeNextSteps: [
      'Do NOT click shortened or unfamiliar links in messages.',
      'Never share OTPs, UPI PINs, ATM PINs, passwords, or remote screen access.',
      'Never pay upfront "processing" or "release" fees via personal UPI/transfers to unlock a loan.',
      'Independently verify any lender or scheme using official .gov.in portals or published bank helpline numbers (not numbers inside the suspicious message).',
    ],
  };
}
