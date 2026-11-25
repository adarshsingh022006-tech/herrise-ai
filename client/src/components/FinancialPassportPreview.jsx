import { ShieldAlert } from 'lucide-react';
import { formatINR, getCategoryLabel } from '../utils/formatters';

export function FinancialPassportPreview({ passport }) {
  if (!passport) return null;

  const { businessSnapshot, metrics, reportPeriodLabel, dataProvenance, plainLanguageSummary, disclaimer } =
    passport;

  return (
    <div className="overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-soft dark:border-violet-900/50 dark:bg-[#171926]">
      <div className="bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 px-6 py-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              Self-Reported Business Planning Summary
            </span>
            <h2 className="mt-2 text-xl font-bold sm:text-2xl">
              {businessSnapshot?.businessName || 'Your Business'}
            </h2>
            <p className="mt-1 text-xs text-violet-100 sm:text-sm">
              {businessSnapshot?.displayName} • {businessSnapshot?.cityState} •{' '}
              {getCategoryLabel(businessSnapshot?.category)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-2.5 text-right backdrop-blur">
            <p className="text-[11px] uppercase tracking-wider text-violet-200">Report Period</p>
            <p className="text-sm font-bold">{reportPeriodLabel}</p>
            <p className="mt-0.5 text-[11px] text-violet-200">{dataProvenance}</p>
          </div>
        </div>
      </div>

      <div className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-xs font-medium text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-200">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{disclaimer}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
        <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Avg Monthly Sales</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {formatINR(metrics?.avgMonthlyIncome)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Avg Monthly Expense</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {formatINR(metrics?.avgMonthlyExpense)}
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50 p-3.5 dark:bg-emerald-950/40">
          <p className="text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">
            Avg Monthly Surplus
          </p>
          <p className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-300">
            {formatINR(metrics?.avgMonthlySurplus)}
          </p>
        </div>
        <div className="rounded-2xl bg-violet-50 p-3.5 dark:bg-violet-950/40">
          <p className="text-[11px] font-semibold uppercase text-violet-700 dark:text-violet-300">
            Record Completeness
          </p>
          <p className="mt-1 text-lg font-bold text-violet-700 dark:text-violet-300">
            {metrics?.recordCompletenessIndicator || 0}%
          </p>
          <p className="text-[10px] text-violet-600/80 dark:text-violet-300/80">
            Internal only • Not a credit score
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 px-6 py-5 dark:border-slate-800">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">Transaction Consistency</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {metrics?.activeMonthsInLast6 || 0} of last 6 months logged
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Cash-Flow Variability</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {metrics?.variabilityLabel || 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Savings Goal Progress</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {metrics?.savingsProgressPercent || 0}% ({formatINR(metrics?.totalSaved)} /{' '}
              {formatINR(metrics?.totalTarget)})
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
          <p className="mb-1 font-bold text-slate-900 dark:text-white">Plain-Language Summary</p>
          <p>{plainLanguageSummary}</p>
        </div>
        {metrics?.completenessExplanation && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            {metrics.completenessExplanation}
          </p>
        )}
      </div>
    </div>
  );
}
