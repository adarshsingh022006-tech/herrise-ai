# Vyapaar AI

**हर व्यवसाय की डिजिटल शक्ति।**  
**AI-Powered Business & Financial Intelligence Platform** for Indian MSMEs, shopkeepers, small business owners, women entrepreneurs, and startups.

---

## About the Project

Vyapaar AI helps Indian small and growing businesses understand their daily cash flow, plan loans responsibly before borrowing, decode complex loan agreements, and make informed growth decisions in simple English and Indian regional languages.

---

## Main Features

- **Financial Decision Twin (Flagship):** Simulate Best-case, Normal-case, and Worst-case cash-flow scenarios before taking a ₹2,00,000+ loan or buying equipment.
- **Business Financial Overview:** Track total income, expenses, estimated cash flow, savings progress, and automated financial alerts.
- **AI Financial Assistant:** Context-aware Q&A grounded in your business records and saved scenarios (English, Hindi & regional support).
- **Smart Bookkeeping & Voice-to-Finance:** Record income and expenses manually or via multilingual voice/text drafts with CSV export.
- **AI Loan Document Decoder:** Extract key terms, fees, penalties, missing APRs, and ask follow-up questions on Key Fact Statements (KFS) / PDFs.
- **Business Growth Scenario Planner:** Explore what happens when sales rise, expenses increase, new capital is added, or demand dips.
- **Community Savings (Samuh):** Digital record-keeping demo for savings groups, member contributions, internal loan requests, and repayments.
- **Reports & Financial Passport:** Generate a user-controlled PDF summary of self-reported business cash flows.
- **EMI & Repayment Stress Simulators + Fraud Awareness Shield + Government Scheme Navigator.**

---

## Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, Recharts, i18next (8 Indian languages)
- **Backend:** Node.js, Express.js, JWT `httpOnly` Cookies, Zod
- **Database:** MongoDB (Mongoose) with graceful `demoStore` non-persistent preview fallback
- **AI Integration:** Google Gemini API (optional, consent-gated) with deterministic fallback
- **Deployment:** Vercel

---

## Getting Started

**Requirements:** Node.js 20+ and MongoDB.

Clone the repository and configure environment files using the provided examples (`server/.env.example` and `client/.env.example`).

```bash
npm run install:all
npm run seed
npm run dev
```

To run the test suite:

```bash
npm test
```

---

## Live Demo

https://herrise-ai.vercel.app

Select **Explore Demo** to explore Vyapaar AI using fictional small business data.

---

## Current Status

Vyapaar AI is a financial education and business planning prototype. Financial simulations are deterministic calculations based on user-provided assumptions—not regulated financial advice, credit scoring, or loan approvals.

External AI, speech, and OCR integrations depend on environment/browser configuration.

---

## Team

- **Adarsh Singh**
- **Khushi Kumari**

Computer Engineering, Second Year  
Bharati Vidyapeeth College of Engineering, Pune
