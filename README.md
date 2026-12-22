# Vyapaar AI

**हर व्यवसाय की डिजिटल शक्ति।**  
A simple, AI-powered business & financial planning web app for Indian shopkeepers, MSMEs, small business owners, women entrepreneurs, and startups.

**Live App:** https://vyapaar-ai-bharat.vercel.app *(Click **Explore Demo** to try immediately — no signup needed!)*

---

## What Does Vyapaar AI Do?

Running a small business means managing daily cash, loans, and seasonal slowdowns without an accountant. Vyapaar AI puts everything in one clean place:

1. **Financial Decision Twin (Main Feature):**  
   Want to take a ₹2,00,000 loan or buy new equipment? Test **Best**, **Normal**, and **Worst-case** outcomes + **Seasonal Off-Season Survival** before you borrow.
2. **Smart Bookkeeping & Voice Entry:**  
   Add daily sales and expenses manually, with voice (`Hindi`, `Marathi`, `English`), or UPI-style text, and export CSV anytime.
3. **Business Financial Overview:**  
   See total income, expenses, estimated cash flow, savings goals, and smart alerts at a glance.
4. **AI Financial Assistant:**  
   Ask questions about your own business numbers, EMI, or pricing in plain English or Hindi.
5. **AI Loan Document Decoder (+ Audio Read-Out):**  
   Paste or upload a PDF loan/KFS document to see hidden fees, penalties, missing rates, ask follow-up questions, or listen to a summary out loud.
6. **Business Growth Planner:**  
   Check what happens if sales grow, costs rise, you open a second shop, or demand drops.
7. **Community Savings (Samuh):**  
   Keep a transparent digital notebook for group savings, member contributions, and internal loans.
8. **Reports, Fraud Shield & Schemes:**  
   Download your **Financial Passport PDF**, check suspicious WhatsApp/SMS messages for scam signs, and browse government scheme verification links.

---

## Quick Start (Run on Your Computer)

You only need **Node.js (v20+)** installed.

```bash
# 1. Install dependencies (root, server, and client)
npm run install:all

# 2. Optional: copy env examples if you want to connect MongoDB or Gemini AI
#    (Without them, the app still runs smoothly in built-in Demo Mode!)
#    server/.env.example -> server/.env
#    client/.env.example -> client/.env

# 3. Start both backend and frontend together
npm run dev
```

Open your browser at **http://localhost:5173** and click **Explore Demo**.

### Other Useful Commands

```bash
npm test      # Run all backend & frontend tests
npm run build # Build frontend for production
npm run seed  # Optional: seed MongoDB with sample data (if MongoDB is running)
```

---

## Built With

- **Frontend:** React.js (Vite), Tailwind CSS, Recharts, Lucide Icons, i18next (8 Indian languages)
- **Backend:** Node.js, Express.js, JWT Cookies, Zod
- **Database:** MongoDB (Mongoose) with instant in-memory demo fallback
- **AI (Optional):** Google Gemini API (with offline educational fallback)

---

## Important Note

Vyapaar AI is a financial education and planning tool — **not** a bank, lender, or credit bureau. It never asks for Aadhaar, PAN, or bank passwords, and does not process real money.

---

## Team

- **Adarsh Singh**
- **Khushi Kumari**

Computer Engineering, Second Year  
Bharati Vidyapeeth College of Engineering, Pune
