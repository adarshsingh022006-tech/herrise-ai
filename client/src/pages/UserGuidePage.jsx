import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  Compass,
  FileBadge2,
  HelpCircle,
  Landmark,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppShell } from '../components/AppShell';
import { GuidedTourModal } from '../components/GuidedTourModal';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

const GUIDE_STEPS = [
  {
    step: 'Step 1',
    icon: Compass,
    title: 'Set Your Language & Business Profile',
    whatItDoes: 'Makes the whole app comfortable in your language and customizes your workspace.',
    howToUse: [
      'Use the language selector in the top-right bar to pick English, हिंदी, मराठी, தமிழ், తెలుగు, বাংলা, ગુજરાતી, or ಕನ್ನಡ.',
      'During onboarding (or in Profile & Settings), enter only basic details: your name, business name, category (e.g., Tiffin or Tailoring), and city/state.',
      'Never enter Aadhaar, PAN, bank account numbers, or passwords.',
    ],
    example: 'Example: "Asha Patil • Asha Tiffin Services • Pune, Maharashtra".',
    linkTo: '/settings',
    linkLabel: 'Open Profile & Settings',
  },
  {
    step: 'Step 2',
    icon: Wallet,
    title: 'Write Daily Sales & Business Expenses',
    whatItDoes: 'Replaces messy paper notebooks so you always know how much money came in and went out.',
    howToUse: [
      'Open "Income & Expenses" from the left sidebar.',
      'Choose the Date, pick "Income (+)" for sales or "Expense (-)" for business costs, type the ₹ amount, and pick a category.',
      'You can search old entries, edit mistakes, delete duplicates, or download everything as an Excel-ready CSV file.',
    ],
    example: 'Example: Income ₹2,400 (Sales — 16 lunch boxes) and Expense ₹850 (Stock & Raw Materials — vegetables & oil).',
    linkTo: '/transactions',
    linkLabel: 'Open Income & Expenses',
  },
  {
    step: 'Step 3',
    icon: FileBadge2,
    title: 'Create Your Self-Reported Financial Passport (PDF)',
    whatItDoes: 'Turns your recorded entries into a neat 1-page summary you can save, print, or share.',
    howToUse: [
      'Once you have logged entries, open "Financial Passport".',
      'Review your Average Monthly Sales, Average Expenses, Net Surplus, and Cash-Flow Variability.',
      'Click "Save Snapshot" to store a copy, or "Download PDF" to save it to your phone or computer.',
    ],
    example: 'Tip: Bring this PDF when discussing plans with a mentor so you do not have to explain numbers from memory.',
    linkTo: '/passport',
    linkLabel: 'Open Financial Passport',
  },
  {
    step: 'Step 4',
    icon: Calculator,
    title: 'Check Monthly Loan EMI Before Borrowing',
    whatItDoes: 'Shows what a loan actually costs every month—including total interest and any separate fee.',
    howToUse: [
      'Open "Loan & EMI Simulator". Move the sliders for Loan Amount (₹), Annual Interest Rate (%), and Months.',
      'Check "Estimated Monthly EMI" and "Total Interest" carefully.',
      'Save up to 3 different options and compare them side-by-side.',
    ],
    example: 'Example: ₹50,000 at 12% nominal rate for 12 months = ~₹4,442/month EMI and ~₹3,309 total interest.',
    linkTo: '/loan-simulator',
    linkLabel: 'Open Loan & EMI Simulator',
  },
  {
    step: 'Step 5',
    icon: Activity,
    title: 'Test a Slow-Season Dip (Repayment Stress Lab)',
    whatItDoes: 'Protects you from tight months by checking if you can still pay bills when sales fall.',
    howToUse: [
      'Open "Stress Simulator". Your average monthly sales and costs can prefill automatically.',
      'Enter your voluntary household expenses and the EMI you want to test.',
      'Move the Revenue Reduction slider to 20% or 30%—if the box turns red, the EMI may be too tight for a slow month.',
    ],
    example: 'Rule of thumb: Always check the -20% sales column before committing to any fixed monthly payment.',
    linkTo: '/stress-simulator',
    linkLabel: 'Open Stress Simulator',
  },
  {
    step: 'Step 6',
    icon: TrendingUp,
    title: 'Plan Business Growth (Best / Base / Worst Cases)',
    whatItDoes: 'Helps you check if buying new equipment or stock is likely to pay for itself.',
    howToUse: [
      'Open "Growth Planner". Enter your current unit orders, price per unit, and the cost of new equipment/stock.',
      'Adjust expected sales growth (%) and expense growth (%).',
      'Compare Best, Base, and Worst cards to see how many months it might take to recover your investment.',
    ],
    example: 'Example: Spending ₹30,000 on a steamer to add 25 corporate tiffins per month.',
    linkTo: '/growth-planner',
    linkLabel: 'Open Growth Planner',
  },
  {
    step: 'Step 7',
    icon: Bot,
    title: 'Ask AI Financial Assistant, Explore Schemes & Book Demo Mentors',
    whatItDoes: 'Gives plain-language answers, shows how to verify official portals, and lets you practice mentor calls.',
    howToUse: [
      'Open "AI Financial Assistant" and tap any suggested question chip (no typing needed to start!).',
      'Open "Scheme Navigator" to learn how to verify real schemes on official .gov.in websites.',
      'Open "Demo Mentors" to pick a fictional mentor slot and practice preparing questions.',
    ],
    example: 'Suggested starter question: "How would a ₹2,00,000 loan affect my cash flow?"',
    linkTo: '/coach',
    linkLabel: 'Open AI Financial Assistant',
  },
];

const GLOSSARY = [
  {
    term: 'Revenue / Sales',
    meaning: 'Total money customers pay you before subtracting any costs.',
  },
  {
    term: 'Business Expenses',
    meaning: 'Money spent only on running the business (ingredients, fabric, gas, rent, delivery, helper pay).',
  },
  {
    term: 'Net Business Surplus',
    meaning: 'Money left over after subtracting business expenses from sales (Sales minus Expenses).',
  },
  {
    term: 'Principal',
    meaning: 'The original amount you borrow before interest is added.',
  },
  {
    term: 'Reducing Balance EMI',
    meaning: 'A fixed monthly payment where interest each month is charged only on the remaining unpaid principal.',
  },
  {
    term: 'Break-Even Point',
    meaning: 'The number of months it takes for extra business profits to recover the cost of new equipment.',
  },
];

export default function UserGuidePage() {
  const { user } = useAuth();
  const [tourOpen, setTourOpen] = useState(false);

  const guideContent = (
    <div className="space-y-8">
      <DisclaimerBanner message="New here? You cannot break anything in Vyapaar AI! Every calculator is safe to experiment with, and your entries stay private to your account." />

      {/* Quick Start Banner */}
      <div className="card-surface flex flex-col justify-between gap-4 bg-gradient-to-r from-violet-600/10 via-purple-600/5 to-emerald-500/10 p-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
            <BookOpen className="h-3.5 w-3.5" />
            Beginner-Friendly Manual
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
            Start in 3 Simple Minutes
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            Follow these 7 steps in order—or launch the quick interactive walkthrough if you prefer guided pop-up cards.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user ? (
            <button type="button" onClick={() => setTourOpen(true)} className="btn-primary">
              <HelpCircle className="h-4 w-4" />
              Start 1-Minute Interactive Tour
            </button>
          ) : (
            <Link to="/register" className="btn-primary">
              Create Free Account →
            </Link>
          )}
        </div>
      </div>

      {/* Safety Checklist */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/60 dark:bg-rose-950/30">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="text-xs leading-relaxed text-rose-950 sm:text-sm dark:text-rose-100">
            <p className="font-bold">3 Safety Rules Before You Begin:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Do <strong>not</strong> type your Aadhaar number, PAN card, UPI PIN, or bank password anywhere in this app.</li>
              <li>All calculators show educational illustrations—always verify real loan terms with official lenders.</li>
              <li>You can delete all your recorded entries anytime inside <strong>Profile & Settings</strong>.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* 7 Detailed Step-by-Step Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Step-by-Step Guide to Every Feature
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {GUIDE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="card-surface flex flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-extrabold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                      {item.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-violet-700 dark:text-violet-300">
                    Why use it: {item.whatItDoes}
                  </p>

                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.howToUse.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                    {item.example}
                  </div>
                </div>

                {user && (
                  <Link to={item.linkTo} className="btn-secondary mt-4 w-full text-xs">
                    {item.linkLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Plain-Language Glossary */}
      <div className="card-surface p-6">
        <div className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-violet-600" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Common Financial Words Made Simple
          </h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GLOSSARY.map((g) => (
            <div
              key={g.term}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <h3 className="text-sm font-bold text-violet-700 dark:text-violet-300">{g.term}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {g.meaning}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Role Guide */}
      <div className="card-surface p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Who Are the 3 Roles in Vyapaar AI?
          </h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs leading-relaxed">
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
            <p className="font-bold text-slate-900 dark:text-white">1. MSME / Business Owner</p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              Records daily sales/expenses, exports Financial Passport PDF, runs Financial Decision Twin &amp; growth simulations, and chats with AI Financial Assistant.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
            <p className="font-bold text-slate-900 dark:text-white">2. Demo Mentor</p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              Publishes practice consultation time slots and writes educational action items for entrepreneurs.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900/60">
            <p className="font-bold text-slate-900 dark:text-white">3. Admin</p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              Manages the demo mentor directory, scheme catalogue, educational guides, and product feedback.
            </p>
          </div>
        </div>
      </div>

      <GuidedTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );

  if (user) {
    return (
      <AppShell
        title="Beginner's Step-by-Step Guide"
        subtitle="Simple instructions, real examples, and plain-language definitions for first-time users."
      >
        {guideContent}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] px-4 py-10 dark:bg-[#0f1018]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Vyapaar AI — Beginner&apos;s Step-by-Step Guide
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Simple instructions, real examples, and plain-language definitions for first-time users.
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/login" className="btn-primary text-xs">
              Explore Demo
            </Link>
            <Link to="/" className="btn-secondary text-xs">
              ← Back to Home
            </Link>
          </div>
        </div>
        {guideContent}
      </div>
    </div>
  );
}
