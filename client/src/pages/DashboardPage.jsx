import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  BookOpen,
  Bot,
  CalendarClock,
  CheckCircle2,
  Cpu,
  FileBarChart2,
  FileSearch,
  HelpCircle,
  Landmark,
  Mic,
  PiggyBank,
  PlusCircle,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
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

const PIE_COLORS = ['#2563eb', '#10b981', '#0ea5e9', '#f59e0b', '#f43f5e', '#6366f1', '#64748b'];

export default function DashboardPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [recentTx, setRecentTx] = useState([]);
  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [loanScenarios, setLoanScenarios] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tourOpen, setTourOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [sumRes, txRes, profRes, loanRes, bookRes] = await Promise.all([
        api.get('/transactions/summary'),
        api.get('/transactions'),
        api.get('/business/profile'),
        api.get('/loans/scenarios'),
        api.get('/consultations/mine'),
      ]);
      setSummary(sumRes.data.summary);
      setRecentTx((txRes.data.transactions || []).slice(0, 5));
      setProfile(profRes.data.profile);
      setGoals(profRes.data.savingsGoals || []);
      setLoanScenarios(loanRes.data.scenarios || []);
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
      <AppShell title="Business Financial Health Overview">
        <LoadingSkeleton rows={3} />
      </AppShell>
    );
  }

  const currentMonth = summary?.currentMonth || { income: 0, expense: 0, surplus: 0 };
  const totals = summary?.totals || { totalIncome: 0, totalExpense: 0, totalSurplus: 0, transactionCount: 0 };
  const totalTarget = goals.reduce((s, g) => s + (g.targetAmount || 0), 0);
  const totalSaved = goals.reduce((s, g) => s + (g.currentSaved || 0), 0);
  const savingsPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const totalMonthlyLoanEmi = loanScenarios.reduce((s, l) => s + (Number(l.monthlyEmi) || 0), 0);
  const totalPlannedPrincipal = loanScenarios.reduce((s, l) => s + (Number(l.principal) || 0), 0);
  const upcoming = bookings[0] || null;
  const topExpense = summary?.expenseByCategory?.[0];

  const dataLabel =
    summary?.provenance?.demoCount > 0 && summary?.provenance?.selfReportedCount === 0
      ? 'Demonstration Data (Synthetic)'
      : summary?.provenance?.demoCount > 0
      ? 'Mixed Self-Reported & Demo Data'
      : 'Self-Reported Data';

  // Build data-driven Financial Health Alerts
  const alerts = [];
  if (currentMonth.surplus < 0) {
    alerts.push({
      tone: 'warn',
      text: `Latest month expenses (${formatINR(currentMonth.expense)}) exceeded income (${formatINR(currentMonth.income)}). Review top costs in Bookkeeping.`,
    });
  } else if (currentMonth.income > 0 && currentMonth.expense / currentMonth.income > 0.8) {
    alerts.push({
      tone: 'warn',
      text: `Operating costs take over 80% of latest monthly income. Even a small sales dip could tighten cash flow.`,
    });
  }
  if (totalMonthlyLoanEmi > 0 && summary?.averages?.monthlySurplus > 0) {
    const ratio = Math.round((totalMonthlyLoanEmi / summary.averages.monthlySurplus) * 100);
    if (ratio > 45) {
      alerts.push({
        tone: 'warn',
        text: `Saved loan scenarios total ${formatINR(totalMonthlyLoanEmi)}/mo (${ratio}% of avg monthly surplus). Test Worst-case scenarios in Financial Twin before borrowing.`,
      });
    }
  }
  if (alerts.length === 0) {
    alerts.push({
      tone: 'ok',
      text:
        totals.transactionCount > 0
          ? `Healthy cash-flow trend: average monthly cash flow is ${formatINR(summary?.averages?.monthlySurplus || 0)}. Keep logging entries regularly.`
          : 'Add your first income and expense entries in Bookkeeping to generate live financial health alerts.',
    });
  }

  return (
    <AppShell
      title="Business Financial Health Overview"
      subtitle={
        profile
          ? `${profile.businessName} • ${profile.city}, ${profile.state} (${dataLabel})`
          : 'Track cash flow, simulate ₹2L+ decisions with Financial Twin, and monitor business health.'
      }
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVoiceOpen((v) => !v)}
            className="btn-primary"
          >
            <Mic className="h-4 w-4" />
            {voiceOpen ? 'Hide Voice Entry' : 'Voice Entry (Mic)'}
          </button>
          <Link to="/transactions" className="btn-secondary">
            <PlusCircle className="h-4 w-4" />
            Bookkeeping
          </Link>
          <Link to="/passport" className="btn-secondary">
            <FileBarChart2 className="h-4 w-4" />
            Reports
          </Link>
        </div>
      }
    >
      <DisclaimerBanner message={t('disclaimers.general')} className="mb-4" />

      {/* Flagship Financial Decision Twin Spotlight Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-emerald-50 p-5 shadow-sm sm:flex-row sm:items-center dark:border-blue-900/50 dark:from-blue-950/40 dark:via-[#131a26] dark:to-emerald-950/30">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            <Sparkles className="h-3 w-3" />
            Flagship Feature • Financial Decision Twin
          </span>
          <h2 className="mt-2 text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
            Planning a ₹2,00,000 loan or business expansion? Simulate Best, Normal &amp; Worst outcomes first.
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            See estimated EMI, monthly cash flow after existing commitments, and sensitivity to income dips.
          </p>
        </div>
        <Link to="/business-digital-twin" className="btn-primary shrink-0">
          <Cpu className="h-4 w-4" />
          Open Financial Twin
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* First-Time Friendly Help Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
        <div className="flex items-center gap-2 text-emerald-950 dark:text-emerald-100">
          <BookOpen className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            <strong>New to HerRise AI 2.0?</strong> Take the 1-minute interactive tour or open the Beginner&apos;s Guide.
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
            Read Guide →
          </Link>
        </div>
      </div>

      {voiceOpen && (
        <div className="mb-6">
          <VoiceBookkeepingPanel compact onTransactionsSaved={loadDashboard} />
        </div>
      )}

      {/* Business Financial Health KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Income"
          value={formatINR(totals.totalIncome)}
          subtitle={`Latest mo: ${formatINR(currentMonth.income)}`}
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          title="Total Expenses"
          value={formatINR(totals.totalExpense)}
          subtitle={
            topExpense
              ? `Top: ${getCategoryLabel(topExpense.category)}`
              : `Latest mo: ${formatINR(currentMonth.expense)}`
          }
          icon={TrendingDown}
          tone="coral"
        />
        <StatCard
          title="Estimated Cash Flow"
          value={formatINR(currentMonth.surplus)}
          subtitle={`6-mo avg: ${formatINR(summary?.averages?.monthlySurplus || 0)}/mo`}
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          title="Saved Loan Scenarios"
          value={formatINR(totalPlannedPrincipal)}
          subtitle={
            loanScenarios.length
              ? `Est. ${formatINR(totalMonthlyLoanEmi)}/mo (${loanScenarios.length} scenario)`
              : 'No saved loan scenarios'
          }
          icon={Landmark}
          tone="slate"
        />
        <StatCard
          title="Business Savings"
          value={formatINR(totalSaved)}
          subtitle={
            totalTarget > 0 ? `${savingsPct}% of ${formatINR(totalTarget)} goal` : 'Set a goal in Settings'
          }
          icon={PiggyBank}
          tone="emerald"
        />
      </div>

      {/* Important Financial Alerts */}
      <div className="mt-6 card-surface p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Financial Health Alerts
          </h2>
        </div>
        <div className="mt-3 space-y-2">
          {alerts.map((al) => (
            <div
              key={al.text}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                al.tone === 'warn'
                  ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200'
              }`}
            >
              {al.tone === 'warn' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span>{al.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Feature Modules Row */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/business-digital-twin"
          className="card-surface flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <Cpu className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
              Flagship
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">Financial Decision Twin</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Best / Normal / Worst scenarios for ₹2L+ loans &amp; investments.
            </p>
          </div>
        </Link>

        <Link
          to="/loan-document-decoder"
          className="card-surface flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
              <FileSearch className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              PDF + Q&amp;A
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">Loan Document Decoder</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Extract rates/fees, flag mismatches &amp; ask follow-up questions.
            </p>
          </div>
        </Link>

        <Link
          to="/community-savings"
          className="card-surface flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-soft"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <PiggyBank className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
              Samuh
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">Community Savings</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Manage group members, pooled savings &amp; loan repayments.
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
              Safety
            </span>
          </div>
          <div className="mt-3">
            <h3 className="text-sm font-bold">Fraud &amp; Scam Shield</h3>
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
          title="Monthly Income vs. Expenses Trend"
          subtitle="Calculated directly from your recorded bookkeeping entries"
        >
          {summary?.monthlySeries?.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Bar dataKey="income" name="Income" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No monthly trend yet"
              description="Add your first income or expense record in Bookkeeping."
              action={
                <Link to="/transactions" className="btn-primary">
                  Open Bookkeeping
                </Link>
              }
            />
          )}
        </ChartCard>

        <ChartCard
          className="lg:col-span-5"
          title="Expense Category Breakdown"
          subtitle="Where business cash is spent"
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
                  <div
                    key={c.category}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60"
                  >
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

      {/* Bottom Row: Recent Transactions & AI Assistant / Consultation */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title="Recent Transactions"
          action={
            <Link to="/transactions" className="text-xs font-bold text-blue-600 hover:underline">
              Open Bookkeeping →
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
          <div className="card-surface p-5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-blue-600" />
              <h3 className="text-base font-bold">AI Financial Assistant</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {totals.transactionCount
                ? `Your recorded average monthly cash flow is ${formatINR(
                    summary?.averages?.monthlySurplus || 0
                  )}. Ask the AI Assistant about cost optimization, loan questions, or cash-flow planning.`
                : 'Log a few sales and expenses to unlock context-aware financial guidance.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/coach" className="btn-primary text-xs">
                Ask AI Assistant
              </Link>
              <Link to="/passport" className="btn-secondary text-xs">
                Download Reports
              </Link>
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Upcoming Demo Consultation</h3>
              <CalendarClock className="h-4 w-4 text-blue-600" />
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
            <Link to="/mentors" className="btn-secondary mt-3 w-full text-xs">
              Browse Demo Mentors
            </Link>
          </div>
        </div>
      </div>

      <GuidedTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </AppShell>
  );
}
