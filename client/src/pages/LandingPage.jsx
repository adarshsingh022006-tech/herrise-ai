import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileSearch,
  Layers,
  Menu,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  TrendingUp,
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
    q: 'Who is HerRise AI 2.0 built for?',
    a: 'Originally born to empower women micro-entrepreneurs, HerRise AI 2.0 now serves women founders, small business owners, self-employed individuals, first-time entrepreneurs, and community savings groups (Samuh) across India.',
  },
  {
    q: 'What makes the Financial Decision Twin the flagship feature?',
    a: 'Before taking a ₹2,00,000 loan or buying equipment, you can test Best-case, Normal-case, and Worst-case scenarios using your own revenue, operating costs, and existing commitments—seeing estimated EMI and cash-flow resilience instantly.',
  },
  {
    q: 'Is HerRise AI a bank, lender, or credit bureau?',
    a: 'No. HerRise AI is a financial education and business planning prototype. It never issues loans, executes real-money transfers, calculates official credit scores, or asks for Aadhaar, PAN, or bank passwords.',
  },
  {
    q: 'How does Community Savings (Samuh) work?',
    a: 'It provides digital record-keeping for self-help and small business savings groups—tracking members, pooled contributions, internal loan requests, and repayments transparently in demo mode without real-money transfers.',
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
      showToast('Entered HerRise AI 2.0 Demo Mode as Asha Patil (Fictional Small Business).');
      navigate('/dashboard');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100">
      {/* Top Educational Banner */}
      <div className="border-b border-blue-200/70 bg-slate-900 px-4 py-2 text-center text-xs font-medium text-slate-100">
        {t('disclaimers.general')}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b0f17]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 font-extrabold text-white shadow-sm">
              HR
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight">HerRise AI 2.0</span>
              <span className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
                Financial Intelligence &amp; Growth Partner
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300">
            <a href="#home" className="hover:text-blue-600">{t('nav.home')}</a>
            <a href="#twin-flagship" className="hover:text-blue-600">Financial Twin</a>
            <a href="#features" className="hover:text-blue-600">{t('nav.features')}</a>
            <a href="#business-model" className="hover:text-blue-600">Ecosystem</a>
            <a href="#faqs" className="hover:text-blue-600">{t('nav.faqs')}</a>
            <Link to="/guide" className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400">
              {t('nav.userGuide')}
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <LanguageSwitcher compact />
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Overview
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
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-[#0f1522]">
            <div className="flex flex-col gap-3 text-sm font-medium">
              <a href="#twin-flagship" onClick={() => setMobileMenu(false)}>Financial Twin</a>
              <a href="#features" onClick={() => setMobileMenu(false)}>{t('nav.features')}</a>
              <a href="#business-model" onClick={() => setMobileMenu(false)}>Ecosystem</a>
              <a href="#faqs" onClick={() => setMobileMenu(false)}>{t('nav.faqs')}</a>
              <Link to="/guide" onClick={() => setMobileMenu(false)}>{t('nav.userGuide')}</Link>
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              {t('landing.badge')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              {t('landing.heroTitle')}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t('landing.heroSubtitle')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExploreDemo}
                disabled={demoLoading}
                className="btn-primary px-6 py-3 text-base"
              >
                {demoLoading ? 'Opening Demo...' : t('nav.exploreDemo')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link to="/register" className="btn-secondary px-6 py-3 text-base">
                {t('nav.getStarted')}
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Built for women founders, small businesses, micro-enterprises &amp; Samuh groups • 8 Indian languages
            </p>
          </div>

          {/* Flagship Financial Decision Twin Preview Card */}
          <div id="twin-flagship" className="lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-[#131a26]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    Flagship Preview • Financial Decision Twin (Demo)
                  </span>
                  <h2 className="mt-1.5 text-lg font-bold">
                    ₹2,00,000 Loan Decision Simulation
                  </h2>
                </div>
                <span className="rounded-xl bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  Est. EMI ~₹9,508/mo
                </span>
              </div>

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Sample illustration: ₹2,00,000 @ 13% p.a. (24 months) against ₹48,000 income &amp; ₹32,000 operating expenses.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    Best-Case (+25% sales)
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-800 dark:text-emerald-200">
                    +₹15,492/mo
                  </p>
                  <p className="mt-0.5 text-[10px] text-emerald-700/80">Estimated Comfortable Buffer</p>
                </div>
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/50 dark:bg-blue-950/30">
                  <p className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    Normal-Case (+10% sales)
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-blue-800 dark:text-blue-200">
                    +₹8,292/mo
                  </p>
                  <p className="mt-0.5 text-[10px] text-blue-700/80">Estimated Positive Cushion</p>
                </div>
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/30">
                  <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    Worst-Case (-10% sales)
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-rose-700 dark:text-rose-300">
                    -₹1,308/mo
                  </p>
                  <p className="mt-0.5 text-[10px] text-rose-700/80">Negative Cash-Flow Risk</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs dark:bg-slate-900/60">
                <span className="text-slate-600 dark:text-slate-300">
                  Estimates based on user assumptions — never guaranteed approval.
                </span>
                <button
                  type="button"
                  onClick={handleExploreDemo}
                  className="font-bold text-blue-600 hover:underline dark:text-blue-400"
                >
                  Try Live →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core 7 Modules Grid */}
      <section id="features" className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-[#0f1522]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              HerRise AI 2.0 Core Ecosystem
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Seven connected modules for small business clarity
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Cpu,
                title: 'Financial Decision Twin (Flagship)',
                desc: 'Test ₹2,00,000+ loans or equipment investments across Best, Normal, and Worst cash-flow scenarios before committing.',
              },
              {
                icon: Bot,
                title: 'AI Financial Assistant',
                desc: 'Context-aware natural-language financial Q&A grounded in your business income, expenses, and saved scenarios.',
              },
              {
                icon: Wallet,
                title: 'Smart Bookkeeping & Voice Entry',
                desc: 'Simple income & expense tracking with CSV export plus Hindi/Marathi/English voice-to-draft entry.',
              },
              {
                icon: FileSearch,
                title: 'AI Loan Document Decoder',
                desc: 'Upload PDF loan/KFS documents to extract rates, fees, penalties, missing APRs, and ask follow-up questions.',
              },
              {
                icon: TrendingUp,
                title: 'Business Growth Scenario Planner',
                desc: 'Model sales increases, rising expenses, new locations, or demand dips with break-even insights.',
              },
              {
                icon: PiggyBank,
                title: 'Community Savings (Samuh)',
                desc: 'Manage savings groups, member lists, pooled contributions, internal loan records, and repayment tracking.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card-surface p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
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

      {/* Inclusive Audience + Business Model Architecture */}
      <section id="business-model" className="py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="card-surface p-6 sm:p-8">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Inclusive Empowerment
            </span>
            <h3 className="mt-3 text-xl font-extrabold">
              Rooted in women empowerment, built for every small business
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              From women-led tiffin, tailoring, and beauty studios to first-time shopkeepers, self-employed artisans, and community Samuh groups—no formal accounting background is required.
            </p>
            <button
              type="button"
              onClick={handleExploreDemo}
              className="btn-primary mt-5"
            >
              Explore Demo Dashboard
            </button>
          </div>

          <div className="card-surface p-6 sm:p-8">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Layers className="h-3.5 w-3.5" />
              Sustainable Business Model Architecture
            </span>
            <h3 className="mt-3 text-xl font-extrabold">
              Designed for scale across Bharat
            </h3>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              {[
                'Freemium Core: Free bookkeeping, EMI tools, and basic financial health insights.',
                'Pro Tier: Advanced AI scenario coaching, multi-document KFS decoding, and custom business reports.',
                'Community (Samuh) SaaS: Group management tools for SHGs and local business collectives.',
                'Institutional & NGO Programmes: Configurable financial literacy and cohort dashboards.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-[#0f1522]">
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
      <footer className="border-t border-slate-200 bg-[#f8fafc] py-10 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0b0f17] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-200">
              HerRise AI 2.0 — Your AI-Powered Financial Intelligence &amp; Business Growth Partner
            </p>
            <p className="mt-1">{t('disclaimers.general')}</p>
          </div>
          <div className="flex flex-wrap gap-4 font-semibold">
            <Link to="/guide" className="hover:text-blue-600">Beginner&apos;s Guide</Link>
            <Link to="/privacy" className="hover:text-blue-600">Privacy &amp; Disclaimer</Link>
            <Link to="/schemes" className="hover:text-blue-600">Scheme Navigator</Link>
            <Link to="/login" className="hover:text-blue-600">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
