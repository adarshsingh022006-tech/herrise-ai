import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calculator,
  CalendarClock,
  Cpu,
  FileBadge2,
  FileSearch,
  HelpCircle,
  Mic,
  PiggyBank,
  PlusCircle,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { StatCard } from '../components/StatCard';
import { ChartCard } from '../components/ChartCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { GuidedTourModal } from '../components/GuidedTourModal';
import { VoiceBookkeepingPanel } from '../components/VoiceBookkeepingPanel';
import { formatDate, formatINR, getCategoryLabel } from '../utils/formatters';
import { useToast } from '../components/ToastProvider';

const PIE_COLORS = ['#7c3aed', '#10b981', '#f43f5e', '#f59e0b', '#06b6d4', '#6366f1', '#64748b'];

export default function DashboardPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tourOpen, setTourOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [sumRes, txRes, profRes, bookRes] = await Promise.all([
        api.get('/transactions/summary'),
        api.get('/transactions'),
        api.get('/business/profile'),
        api.get('/consultations/mine'),
      ]);
      setSummary(sumRes.data.summary);
      setRecentTx((txRes.data.transactions || []).slice(0, 5));
      setProfile(profRes.data.profile);
      setGoals(profRes.data.savingsGoals || []);
      setBookings((bookRes.data.bookings || []).filter((b) => b.status === 'scheduled'));
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <AppShell title={t('dashboard.title')}>
        <LoadingSkeleton rows={3} />
      </AppShell>
    );
  }

  const currentMonth = summary?.currentMonth || { income: 0, expense: 0, surplus: 0 };
  const totalTarget = goals.reduce((s, g) => s + (g.targetAmount || 0), 0);
  const totalSaved = goals.reduce((s, g) => s + (g.currentSaved || 0), 0);
  const savingsPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const upcoming = bookings[0] || null;
  const topExpense = summary?.expenseByCategory?.[0];

  const dataLabel =
    summary?.provenance?.demoCount > 0 && summary?.provenance?.selfReportedCount === 0
      ? 'Sample Demo Data'
      : summary?.provenance?.demoCount > 0
      ? 'Mixed Self-Reported & Demo Data'
      : 'Self-Reported Data';

  return (
    <AppShell
      title={t('dashboard.title')}
      subtitle={
        profile
          ? `${profile.businessName} • ${profile.city}, ${profile.state} (${dataLabel})`
          : 'Record your daily income and expenses to see live business insights.'
      }
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVoiceOpen((v) => !v)}
            className="btn-primary"
          >
            <Mic className="h-4 w-4" />
            {voiceOpen ? 'Hide Voice Mic' : 'Voice Entry (Mic)'}
          </button>
          <Link to="/transactions" className="btn-secondary">
            <PlusCircle className="h-4 w-4" />
            Add Entry
          </Link>
          <Link to="/passport" className="btn-secondary">
            <FileBadge2 className="h-4 w-4" />
            Financial Passport
          </Link>
        </div>
      }
    >
      <DisclaimerBanner message={t('disclaimers.general')} className="mb-4" />

      {/* First-Time Friendly Help Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
        <div className="flex items-center gap-2 text-emerald-950 dark:text-emerald-100">
          <BookOpen className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            <strong>New to HerRise AI?</strong> Take a 1-minute step-by-step tour or open the Beginner&apos;s Guide with simple examples.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Interactive Tour
          </button>
          <Link
            to="/guide"
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
          >
            Read Full Guide →
          </Link>
        </div>
      </div>

      {voiceOpen && (
        <div className="mb-6">
          <VoiceBookkeepingPanel
            compact
            onTransactionsSaved={() => {
              loadDashboard();
            }}
          />
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('dashboard.monthlyRevenue')}
          value={formatINR(currentMonth.income)}
          subtitle={`Month: ${currentMonth.month} • ${dataLabel}`}
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          title={t('dashboard.monthlyExpenses')}
          value={formatINR(currentMonth.expense)}
          subtitle={
            topExpense
              ? `Top category: ${getCategoryLabel(topExpense.category)}`
              : 'No expenses logged yet'
          }
          icon={TrendingDown}
          tone="coral"
        />
        <StatCard
          title={t('dashboard.estimatedSurplus')}
          value={formatINR(currentMonth.surplus)}
          subtitle={`6-mo avg: ${formatINR(summary?.averages?.monthlySurplus || 0)}`}
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          title={t('dashboard.savingsProgress')}
          value={`${savingsPct}%`}
          subtitle={
            totalTarget > 0
              ? `${formatINR(totalSaved)} of ${formatINR(totalTarget)}`
              : 'Set a goal in Settings'
          }
          icon={PiggyBank}
          tone="slate"
        />
      </div>

      {/* 4 Advanced AI & Planning Feature Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          className="card-surface flex flex-col justify-between p-4 text-left transition hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-violet-50 p-2 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <Mic className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600">
              HI / MR / EN
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">Voice-to-Finance AI</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Speak sales &amp; purchases, review drafts, and save to ledger.
            </p>
          </div>
        </button>

        <Link
          to="/business-digital-twin"
          className="card-surface flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Cpu className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              What-If Twin
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">{t('nav.businessTwin')}</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Simulate equipment investments across 3 scenarios.
            </p>
          </div>
        </Link>

        <Link
          to="/loan-document-decoder"
          className="card-surface flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-violet-50 p-2 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <FileSearch className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600">
              PDF &amp; KFS
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">{t('nav.loanDecoder')}</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Extract loan terms, check EMI math &amp; spot missing APRs.
            </p>
          </div>
        </Link>

        <Link
          to="/fraud-shield"
          className="card-surface flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
              Scam Check
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">{t('nav.fraudShield')}</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Screen suspicious loan offers &amp; learn warning signs.
            </p>
          </div>
        </Link>
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title={t('dashboard.incomeVsExpense')}
          subtitle="Calculated directly from your recorded transactions"
        >
          {summary?.monthlySeries?.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Bar dataKey="income" name="Income" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#fb7185" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No monthly trend yet"
              description="Add your first income or expense record to populate the 6-month chart."
              action={
                <Link to="/transactions" className="btn-primary">
                  Record First Entry
                </Link>
              }
            />
          )}
        </ChartCard>

        <ChartCard
          className="lg:col-span-5"
          title={t('dashboard.expenseBreakdown')}
          subtitle="Where business cash is going"
        >
          {summary?.expenseByCategory?.length ? (
            <div className="flex flex-col items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.expenseByCategory}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {summary.expenseByCategory.map((entry, idx) => (
                        <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [formatINR(val), getCategoryLabel(name)]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid w-full grid-cols-2 gap-1.5 text-xs">
                {summary.expenseByCategory.slice(0, 6).map((c, idx) => (
                  <div key={c.category} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60">
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate">{getCategoryLabel(c.category)}</span>
                    </span>
                    <span className="font-bold">{formatINR(c.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={TrendingDown}
              title="No expenses categorized"
              description="Expense entries will appear here grouped by category."
            />
          )}
        </ChartCard>
      </div>

      {/* Bottom Grid: Recent Transactions, Passport Preview, Mentor & AI Insights */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title={t('dashboard.recentTransactions')}
          action={
            <Link to="/transactions" className="text-xs font-bold text-violet-600 hover:underline">
              Manage all →
            </Link>
          }
        >
          {recentTx.length ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTx.map((tx) => (
                <div key={tx._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {getCategoryLabel(tx.category)}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {formatDate(tx.date)} • {tx.notes || 'No notes'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-bold ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No transactions yet"
              description="Start logging daily sales and costs."
            />
          )}
        </ChartCard>

        <div className="space-y-6 lg:col-span-5">
          {/* Passport Preview */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t('dashboard.passportPreview')}</h3>
              <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                Self-Reported
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              {summary?.consistency?.activeMonthsInLast6 || 0} of last 6 months recorded • Record completeness:{' '}
              <strong>{summary?.consistency?.recordCompletenessIndicator || 0}%</strong> (internal indicator, not a credit score).
            </p>
            <Link to="/passport" className="btn-primary mt-4 w-full">
              <FileBadge2 className="h-4 w-4" />
              View & Export PDF Passport
            </Link>
          </div>

          {/* Upcoming Demo Consultation */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t('dashboard.upcomingConsultation')}</h3>
              <CalendarClock className="h-4 w-4 text-violet-600" />
            </div>
            {upcoming ? (
              <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/60">
                <p className="font-bold text-slate-900 dark:text-white">
                  {upcoming.mentorId?.name || 'Demo Mentor'} ({upcoming.mentorId?.label || 'Demo Mentor'})
                </p>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  {upcoming.date} • {upcoming.timeSlot}
                </p>
                <p className="mt-1 text-slate-500">Topic: {upcoming.topic}</p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                No upcoming demo mentor sessions scheduled.
              </p>
            )}
            <Link to="/mentors" className="btn-secondary mt-3 w-full">
              Browse Demo Mentors
            </Link>
          </div>

          {/* Educational Insights & Quick Actions */}
          <div className="card-surface p-5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-violet-600" />
              <h3 className="text-base font-bold">{t('dashboard.aiInsights')}</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {summary?.totals?.transactionCount
                ? `Your recorded average monthly surplus is ${formatINR(
                    summary.averages.monthlySurplus
                  )} with ${summary.variability.label.toLowerCase()}. Test how a 20% slow-month dip affects your obligations before taking on fixed monthly payments.`
                : 'Log a few weeks of sales and costs to unlock tailored educational cash-flow reflections.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/loan-simulator" className="btn-secondary text-xs">
                <Calculator className="h-3.5 w-3.5" />
                EMI Lab
              </Link>
              <Link to="/coach" className="btn-secondary text-xs">
                <ArrowRight className="h-3.5 w-3.5" />
                Ask Guide
              </Link>
            </div>
          </div>
        </div>
      </div>

      <GuidedTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </AppShell>
  );
}
