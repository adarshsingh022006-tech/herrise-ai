import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppShell } from '../components/AppShell';

function PrivacyBody() {
  return (
    <div className="space-y-6">
      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-2 text-violet-600">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Educational Prototype Disclaimer
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Vyapaar AI is a financial education and business intelligence prototype built to help Indian MSMEs, shopkeepers, small business owners, women entrepreneurs, and startups practice bookkeeping, explore cash-flow scenarios, and understand borrowing terms. It is <strong>not</strong> a bank, lender, NBFC, credit bureau, payment gateway, or regulated investment adviser.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
          <li>
            <strong>Financial Passport:</strong> All figures originate from self-reported or clearly labeled sample entries. It is not an official credit score, bank statement, verification certificate, or loan approval.
          </li>
          <li>
            <strong>Loan & EMI Simulator:</strong> Uses fixed annual nominal interest with monthly reducing balance for educational illustration only. Nominal interest rate is not equivalent to a regulated APR or Key Facts Statement.
          </li>
          <li>
            <strong>Government Scheme Navigator:</strong> Displays clearly labeled demo placeholders and public portal links (such as myscheme.gov.in). Always verify eligibility and document rules directly on official <code>.gov.in</code> portals.
          </li>
          <li>
            <strong>Demo Mentors:</strong> Mentor profiles and appointment slots are fictional educational prototypes, not licensed advisory services.
          </li>
        </ul>
      </div>

      <div className="card-surface p-6 sm:p-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Privacy Policy & Data Minimization
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
          <li>
            We never ask for Aadhaar, PAN, bank account numbers, UPI PINs, or banking passwords.
          </li>
          <li>
            Authentication tokens are stored in secure <code>httpOnly</code> cookies and passwords are hashed with bcrypt.
          </li>
          <li>
            Each entrepreneur can only read, edit, and delete their own financial records.
          </li>
          <li>
            External AI processing (when configured) requires your explicit consent toggle and can be switched off anytime in Settings or AI Financial Assistant.
          </li>
          <li>
            You can delete all your recorded transactions, simulations, passports, chats, and bookings at any time from Profile & Settings.
          </li>
        </ul>
      </div>
    </div>
  );
}

export default function PrivacyPage() {
  const { user } = useAuth();

  if (user) {
    return (
      <AppShell
        title="Privacy & Educational Disclaimer"
        subtitle="How Vyapaar AI protects your data and explains prototype boundaries."
      >
        <PrivacyBody />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] px-4 py-10 dark:bg-[#0f1018]">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-extrabold sm:text-3xl">Privacy & Educational Disclaimer</h1>
          <Link to="/" className="btn-secondary text-xs">
            ← Back to Home
          </Link>
        </div>
        <PrivacyBody />
      </div>
    </div>
  );
}
