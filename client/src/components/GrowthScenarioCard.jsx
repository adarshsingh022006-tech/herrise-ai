import { formatINR } from '../utils/formatters';

export function GrowthScenarioCard({ scenario, tone = 'violet' }) {
  const borderClass =
    tone === 'emerald'
      ? 'border-emerald-200 dark:border-emerald-900/60'
      : tone === 'coral'
      ? 'border-rose-200 dark:border-rose-900/60'
      : 'border-violet-200 dark:border-violet-900/60';

  const badgeClass =
    tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : tone === 'coral'
      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
      : 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300';

  return (
    <div className={`card-surface border-2 p-5 ${borderClass}`}>
      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${badgeClass}`}>
        {scenario.name}
      </span>
      <div className="mt-4 space-y-2.5 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Projected Revenue</span>
          <span className="font-bold text-slate-900 dark:text-white">
            {formatINR(scenario.projectedRevenue)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Projected Costs</span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {formatINR(scenario.projectedExpenses)}
          </span>
        </div>
        <div className="flex justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Monthly Surplus
          </span>
          <span
            className={`font-bold ${
              scenario.projectedMonthlySurplus >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {formatINR(scenario.projectedMonthlySurplus)}
          </span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-slate-500">Estimated Break-even</span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {scenario.breakEvenMonths === null
              ? 'Not reached (no net gain)'
              : `${scenario.breakEvenMonths} months`}
          </span>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">
        Assumptions: Sales {scenario.salesChangePercent > 0 ? '+' : ''}
        {scenario.salesChangePercent}%, Expenses {scenario.expenseChangePercent > 0 ? '+' : ''}
        {scenario.expenseChangePercent}%
      </p>
    </div>
  );
}
