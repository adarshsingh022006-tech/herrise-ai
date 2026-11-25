import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  FileBadge2,
  Landmark,
  Menu,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useToast } from '../components/ToastProvider';
import { getErrorMessage } from '../api/client';

const FAQS = [
  {
    q: 'Is HerRise AI a bank, lender, or credit bureau?',
    a: 'No. HerRise AI is a financial education and business planning prototype. It does not issue loans, collect payments, calculate official credit scores, or verify banking documents.',
  },
  {
    q: 'Do I need to enter Aadhaar, PAN, or bank account numbers?',
    a: 'Never. HerRise AI follows strict data minimization and only asks for basic business details such as business category, city/state, and self-reported income or expenses.',
  },
  {
    q: 'What is the Self-Reported Financial Passport?',
    a: 'It is a downloadable PDF summary generated strictly from the entries you record in the app. It helps you see monthly trends and prepare questions for mentors or lenders—it is not an official bank statement or credit report.',
  },
  {
    q: 'Can I use HerRise AI in Hindi or Marathi?',
    a: 'Yes! You can switch between English, Hindi (हिंदी), and Marathi (मराठी) at any time from the top navigation bar.',
  },
];

export default function LandingPage() {
  const { t } = useTranslation();
  const { demoLogin, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const handleExploreDemo = async () => {
    setDemoLoading(true);
    try {
      await demoLogin('entrepreneur');
      showToast('Entered Demo Mode as Asha Patil (Fictional Entrepreneur).');
      navigate('/dashboard');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900 dark:bg-[#0f1018] dark:text-slate-100">
      {/* Top Educational Banner */}
      <div className="border-b border-violet-200/70 bg-violet-950 px-4 py-2 text-center text-xs font-medium text-violet-100">
        {t('disclaimers.general')}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-[#0f1018]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-emerald-500 font-extrabold text-white shadow-sm">
              HR
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight">{t('brand.name')}</span>
              <span className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
                {t('brand.tagline')}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300">
            <a href="#home" className="hover:text-violet-600">{t('nav.home')}</a>
            <a href="#how-it-works" className="hover:text-violet-600">{t('nav.howItWorks')}</a>
            <a href="#features" className="hover:text-violet-600">{t('nav.features')}</a>
            <a href="#impact" className="hover:text-violet-600">{t('nav.impact')}</a>
            <a href="#faqs" className="hover:text-violet-600">{t('nav.faqs')}</a>
            <Link to="/guide" className="font-semibold text-violet-700 hover:text-violet-800 dark:text-violet-300">
              {t('nav.userGuide')}
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <LanguageSwitcher compact />
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn-primary">
                  {t('nav.getStarted')}
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-[#131520]">
            <div className="flex flex-col gap-3 text-sm font-medium">
              <a href="#how-it-works" onClick={() => setMobileMenu(false)}>{t('nav.howItWorks')}</a>
              <a href="#features" onClick={() => setMobileMenu(false)}>{t('nav.features')}</a>
              <a href="#impact" onClick={() => setMobileMenu(false)}>{t('nav.impact')}</a>
              <a href="#faqs" onClick={() => setMobileMenu(false)}>{t('nav.faqs')}</a>
              <div className="pt-2">
                <LanguageSwitcher />
              </div>
              <div className="flex gap-2 pt-2">
                <Link to="/login" className="btn-secondary flex-1">{t('nav.login')}</Link>
                <Link to="/register" className="btn-primary flex-1">{t('nav.getStarted')}</Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1 text-xs font-bold text-violet-800 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              {t('landing.badge')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              {t('landing.heroTitle')}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t('landing.heroSubtitle')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                {t('nav.getStarted')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleExploreDemo}
                disabled={demoLoading}
                className="btn-secondary px-6 py-3 text-base"
              >
                {demoLoading ? 'Opening Demo...' : t('nav.exploreDemo')}
              </button>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              No Aadhaar, PAN, or bank credentials required • 8 Indian Languages (EN, हिंदी, मराठी, தமிழ், తెలుగు, বাংলা, ગુજરાતી, ಕನ್ನಡ)
            </p>
          </div>

          {/* Visual Mock Dashboard Illustration */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-violet-200/80 bg-white p-5 shadow-soft sm:p-6 dark:border-slate-800 dark:bg-[#171926]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    Fictional Demo Snapshot • Asha Tiffin Services
                  </span>
                  <h2 className="mt-1.5 text-lg font-bold">Monthly Cash-Flow Clarity</h2>
                </div>
                <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Self-Reported
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-violet-50/70 p-3 dark:bg-violet-950/40">
                  <p className="text-[11px] font-semibold text-slate-500">Sample Sales</p>
                  <p className="mt-1 text-lg font-extrabold text-violet-700 dark:text-violet-300">
                    ₹49,500
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50/70 p-3 dark:bg-rose-950/40">
                  <p className="text-[11px] font-semibold text-slate-500">Sample Costs</p>
                  <p className="mt-1 text-lg font-extrabold text-rose-600 dark:text-rose-300">
                    ₹33,550
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 p-3 dark:bg-emerald-950/40">
                  <p className="text-[11px] font-semibold text-slate-500">Est. Surplus</p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                    ₹15,950
                  </p>
                </div>
              </div>

              {/* Mini bar visualization */}
              <div className="mt-5 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/60">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>6-Month Trend Illustration</span>
                  <span>Sales vs Expenses</span>
                </div>
                <div className="flex h-24 items-end gap-3">
                  {[
                    [65, 45],
                    [72, 48],
                    [62, 46],
                    [82, 54],
                    [90, 56],
                    [85, 53],
                  ].map(([inc, exp], idx) => (
                    <div key={idx} className="flex flex-1 items-end gap-1">
                      <div
                        className="w-1/2 rounded-t-md bg-violet-500"
                        style={{ height: `${inc}%` }}
                      />
                      <div
                        className="w-1/2 rounded-t-md bg-rose-400"
                        style={{ height: `${exp}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/40">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Sample EMI Check: ₹50,000 @ 12% (12m)
                </span>
                <span className="font-bold text-violet-700 dark:text-violet-300">~₹4,442 / mo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="border-y border-slate-200/70 bg-white py-14 dark:border-slate-800 dark:bg-[#131520]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
              The Everyday Challenge
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Why informal bookkeeping makes planning harder
            </h2>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Mixed Household & Business Cash',
                desc: 'When daily tiffin, tailoring, or parlour sales mix with household spending, it is hard to know whether the business truly generated a monthly surplus.',
              },
              {
                title: 'Unclear Borrowing Costs',
                desc: 'Headline interest rates can hide reducing-balance mechanics, processing fees, or what happens during a 20% slow-season dip.',
              },
              {
                title: 'Scattered Records',
                desc: 'Paper notebooks get misplaced. Having a clean self-reported summary makes mentor discussions and personal planning much easier.',
              },
            ].map((item) => (
              <div key={item.title} className="card-surface p-6">
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Connected Journey */}
      <section id="how-it-works" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
              Connected Learning Journey
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              From daily entries to confident business planning
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { step: '1', title: 'Business Records', desc: 'Log daily sales & expenses' },
              { step: '2', title: 'Financial Passport', desc: 'Export self-reported PDF' },
              { step: '3', title: 'EMI & Stress Lab', desc: 'Test 10–30% income dips' },
              { step: '4', title: 'Growth Scenarios', desc: 'Compare best/base/worst' },
              { step: '5', title: 'HerRise Guide', desc: 'Learn in EN / HI / MR' },
              { step: '6', title: 'Demo Mentors', desc: 'Practice session prep' },
            ].map((item) => (
              <div key={item.step} className="card-surface relative p-5 text-center">
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">
                  {item.step}
                </div>
                <h3 className="mt-3 text-sm font-bold">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-slate-200/70 bg-white py-16 dark:border-slate-800 dark:bg-[#131520]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Built for real micro-businesses</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Tailoring, tiffin services, beauty parlours, homemade crafts, and local retail—all in one clean multilingual workspace.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Wallet,
                title: 'Income & Expense Manager',
                desc: 'Track sales, stock, rent, utilities, and helper stipends with CSV export and live charts.',
              },
              {
                icon: FileBadge2,
                title: 'Self-Reported Financial Passport',
                desc: 'Generate a clean, user-controlled PDF summary with clear data provenance and zero fake credit scores.',
              },
              {
                icon: Calculator,
                title: 'Loan, EMI & Stress Simulators',
                desc: 'Inspect full reducing-balance schedules, compare 3 scenarios, and test revenue dips.',
              },
              {
                icon: TrendingUp,
                title: 'Business Growth Planner',
                desc: 'Model expansion costs and seasonal swings across Best, Base, and Worst illustrative scenarios.',
              },
              {
                icon: Bot,
                title: 'HerRise Guide (AI Coach)',
                desc: 'Educational guidance on pricing, bookkeeping, and lender questions with strict consent controls.',
              },
              {
                icon: Users,
                title: 'Schemes & Demo Mentors',
                desc: 'Learn how to verify official portals and practice consultation booking with fictional demo mentors.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card-surface p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fictional Example Journey + Mission & Impact */}
      <section id="impact" className="py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="card-surface p-6 sm:p-8">
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Fictional Example Journey
            </span>
            <h3 className="mt-3 text-xl font-extrabold">
              How Asha Patil uses HerRise AI (Demo Persona)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Asha runs a fictional home-cooked tiffin service in Pune. By recording weekly subscriptions and raw-material costs for 6 months, she spots seasonal dips, tests whether a ₹50,000 steamer purchase breaks even, and prepares clear questions before speaking with a mentor.
            </p>
            <button
              type="button"
              onClick={handleExploreDemo}
              className="btn-primary mt-5"
            >
              Open Asha&apos;s Demo Workspace
            </button>
          </div>

          <div className="card-surface p-6 sm:p-8">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Mission & Responsible Design
            </span>
            <h3 className="mt-3 text-xl font-extrabold">
              Financial clarity without pressure to borrow
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Highlights both upside and downside scenarios before major spending.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Never fabricates credit scores, scheme endorsements, or loan approvals.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Lets users delete their own demo records at any time in Settings.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="border-t border-slate-200/70 bg-white py-16 dark:border-slate-800 dark:bg-[#131520]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-extrabold sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card-surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-3.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:border-slate-800 dark:text-slate-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-[#faf8f5] py-10 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0f1018] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-200">
              {t('brand.name')} — {t('brand.tagline')}
            </p>
            <p className="mt-1">{t('disclaimers.general')}</p>
          </div>
          <div className="flex flex-wrap gap-4 font-semibold">
            <Link to="/guide" className="hover:text-violet-600">Beginner&apos;s Guide</Link>
            <Link to="/privacy" className="hover:text-violet-600">Privacy & Disclaimer</Link>
            <Link to="/schemes" className="hover:text-violet-600">Scheme Navigator</Link>
            <Link to="/login" className="hover:text-violet-600">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
