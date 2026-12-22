import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, X } from 'lucide-react';

const TOUR_STEPS = [
  {
    title: 'Welcome to Vyapaar AI!',
    body: 'Think of Vyapaar AI as your digital business notebook and financial intelligence partner. You do NOT need any bank login, Aadhaar, or PAN card to use it.',
    tip: 'Switch your preferred language anytime from the language dropdown in the top-right corner (8 Indian languages supported).',
    route: '/dashboard',
    routeLabel: 'Stay on Overview',
  },
  {
    title: 'Step 1: Write Daily Sales & Costs',
    body: 'Open "Income & Expenses" from the left menu. Whenever you sell items or buy raw materials, enter the Date, Amount (₹), and Category.',
    tip: 'Example: Sold 15 tiffins for ₹2,250 → Income (+). Bought gas & vegetables for ₹900 → Expense (-).',
    route: '/transactions',
    routeLabel: 'Go to Income & Expenses',
  },
  {
    title: 'Step 2: See Your Dashboard Update Automatically',
    body: 'As soon as you save an entry, your Dashboard recalculates Monthly Revenue, Expenses, Net Surplus (what stays with you), and charts.',
    tip: 'Green numbers mean money coming in or surplus; Coral/Red shows expenses.',
    route: '/dashboard',
    routeLabel: 'View Dashboard',
  },
  {
    title: 'Step 3: Download Your Financial Passport (PDF)',
    body: 'Open "Financial Passport" to view a clean 1-page summary of your business history and download it as a PDF.',
    tip: 'Remember: It is a self-reported planning report for your own use—not a bank statement or credit score.',
    route: '/passport',
    routeLabel: 'Open Financial Passport',
  },
  {
    title: 'Step 4: Test Borrowing Safely (EMI + Stress Lab)',
    body: 'Before buying new equipment on installments, use "Loan & EMI Simulator" to see the exact monthly payment, then open "Stress Simulator" to check what happens if sales drop by 20%.',
    tip: 'If a 20% dip turns your surplus red (negative), consider waiting or saving a buffer first.',
    route: '/loan-simulator',
    routeLabel: 'Try EMI Simulator',
  },
  {
    title: 'Step 5: Ask Vyapaar AI Assistant Anytime',
    body: 'Confused about pricing, bookkeeping, or what to ask a lender? Open "AI Financial Assistant" and tap any suggested question chip.',
    tip: 'You can also read the full Step-by-Step Beginner Guide anytime from the "? Guide" button at the top.',
    route: '/coach',
    routeLabel: 'Open AI Financial Assistant',
  },
];

export function GuidedTourModal({ open, onClose }) {
  const [stepIndex, setStepIndex] = useState(0);
  const navigate = useNavigate();

  if (!open) return null;

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const handleClose = () => {
    localStorage.setItem('herrise_tour_seen', 'true');
    setStepIndex(0);
    onClose();
  };

  const handleOpenRoute = () => {
    handleClose();
    navigate(step.route);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
    >
      <div className="card-surface w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Guided Tour • Step {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close guided tour"
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Progress dots */}
          <div className="mb-4 flex gap-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition ${
                  idx <= stepIndex ? 'bg-violet-600' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <h3 id="tour-title" className="text-lg font-extrabold text-slate-900 dark:text-white">
            {step.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {step.body}
          </p>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <strong>Helpful Tip:</strong> {step.tip}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleOpenRoute}
              className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
            >
              {step.routeLabel} →
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => i - 1)}
                  className="btn-secondary text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              )}
              {isLast ? (
                <button type="button" onClick={handleClose} className="btn-primary text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Finish Tour
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => i + 1)}
                  className="btn-primary text-xs"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
