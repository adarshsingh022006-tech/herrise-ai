# HerRise AI

**Empowering Women Through Financial Independence**

HerRise AI is a full-stack MERN financial education and business planning prototype built for women micro-entrepreneurs in India (tailoring, tiffin services, beauty services, homemade products, local retail, and small local services).

> **Important Educational Disclaimer:** HerRise AI is a financial education and planning prototype—**not** a bank, lender, NBFC, credit bureau, payment processor, or regulated investment adviser. It does not issue loans, disburse money, compute official credit scores, or collect Aadhaar, PAN, or banking credentials.

---

## Core Connected Journey

1. **Self-Reported Business Records** — Daily/monthly income and expense tracking with categories, search, filters, and CSV export.
2. **Financial Passport** — User-controlled, downloadable PDF planning summary built strictly from recorded entries with clear data provenance (`self-reported` vs `sample/demo`).
3. **Loan & EMI Simulator** — Fixed annual nominal rate with monthly reducing balance EMI calculator, zero-interest support, full amortization schedule, PDF export, and 3-scenario comparison.
4. **Repayment Stress Simulator** — Evaluate 10%, 20%, 30%, or custom revenue dips and seasonal swings against obligations and savings buffers.
5. **Business Growth Planner** — Compare Best, Base, and Worst illustrative scenarios from user-adjustable assumptions with break-even estimates and action checklists.
6. **HerRise Guide (AI Coach) & Beginner's Manual** — Multilingual educational assistant across 8 Indian languages (`English`, `हिंदी`, `मराठी`, `தமிழ்`, `తెలుగు`, `বাংলা`, `ગુજરાતી`, `ಕನ್ನಡ`) with backend-only optional Gemini integration, explicit user consent gating, deterministic local Demo Guidance fallback, plus a dedicated **Beginner's Step-by-Step Guide** (`/guide`) and **1-Minute Interactive Tour**.
7. **Government Scheme Navigator & Demo Mentors** — Searchable scheme guide cards with verification instructions, plus fictional Demo Mentor slot booking, consultation history, and Admin management console.
8. **Voice-to-Finance AI** — Multilingual (Hindi, Marathi, English) voice/text bookkeeping assistant with explicit mic permission, editable transaction drafts, ambiguity detection, and cash-surplus breakdown before saving to MongoDB (`/api/voice/parse`).
9. **AI Business Digital Twin (`/business-digital-twin`)** — Deterministic Optimistic/Expected/Conservative what-if simulator with baseline ledger pull, break-even & investment recovery tracking, sensitivity sliders, scenario saving/comparison, and Growth Planner handoff.
10. **AI Loan Document Decoder (`/loan-document-decoder`)** — Short-lived in-memory PDF Key Fact Statement (KFS) & offer parser with source excerpts/page numbers, PII masking, apparent EMI mismatch flags, EMI calculator cross-check, and PDF summary download.
11. **Financial Fraud & Scam Awareness Shield (`/fraud-shield`)** — Explainable rule-based screening for upfront fees, OTP/PIN requests, artificial urgency, guaranteed approvals, shortened links (never fetched/visited), and interactive scam-spotting training.

---

## Tech Stack

- **Frontend (`/client`):** React 18 (Vite, JSX), Tailwind CSS, React Router, TanStack Query, Recharts, Lucide React, Framer Motion, React Hook Form + Zod, i18next (`en`, `hi`, `mr`, `ta`, `te`, `bn`, `gu`, `kn`), Axios, jsPDF + jspdf-autotable.
- **Backend (`/server`):** Node.js, Express.js, MongoDB + Mongoose, JWT in secure `httpOnly` cookies, bcryptjs, Helmet, CORS, express-rate-limit, Zod.

---

## Setup & Running Locally

### 1. Prerequisites
- **Node.js** v20+ and **npm**
- **MongoDB** (Local Community Server at `mongodb://127.0.0.1:27017/herrise_ai` or MongoDB Atlas URI)
  > Note: If MongoDB is unavailable during local evaluation and `ENABLE_DEMO_FALLBACK=true` is set in `server/.env`, the server starts in a clearly labeled **Non-Persistent Demo Preview** mode so every UI workflow remains testable in memory.

### 2. Environment Files
Copy the example environment files and configure your secrets:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Key `server/.env` variables:
- `MONGODB_URI=mongodb://127.0.0.1:27017/herrise_ai`
- `JWT_SECRET=<long-random-secret>`
- `CLIENT_ORIGIN=http://localhost:5173`
- `GEMINI_API_KEY=` *(optional; kept strictly server-side and only invoked when the user grants external AI consent)*
- `BHASHINI_API_KEY=` & `BHASHINI_USER_ID=` *(optional; when omitted, Voice-to-Finance uses Browser Web Speech API with manual text & sample fallback)*
- `OCR_API_KEY=` *(optional; when omitted, Loan Document Decoder parses digital text-layer PDFs via `pdf-parse` and reports honestly when scanned PDFs/images cannot be read)*

### 3. Install Dependencies

```bash
npm run install:all
```

### 4. Seed Fictional Demo Data (into MongoDB)

```bash
npm run seed
```

### 5. Run Frontend & Backend Simultaneously

```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

---

## Fictional Demo Accounts

All demo personas and financial records are 100% fictional:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Entrepreneur** | Asha Patil (*Asha Tiffin Services, Pune*) | `asha@herrise.demo` | `HerRiseDemo@2026` |
| **Demo Mentor** | Meera Deshmukh | `mentor@herrise.demo` | `HerRiseDemo@2026` |
| **Admin** | HerRise Demo Admin | `admin@herrise.demo` | `HerRiseDemo@2026` |

You can also click **Explore Demo** on the Landing Page or use the quick role buttons on `/login`.

---

## Scripts

- `npm run dev` — Run Express backend and Vite frontend concurrently
- `npm run build` — Production build of the React frontend (`/client/dist`)
- `npm run seed` — Seed fictional demo data into MongoDB
- `npm test` — Run backend (EMI, stress, growth, auth, ownership, booking) and frontend (EMI & i18n) tests
