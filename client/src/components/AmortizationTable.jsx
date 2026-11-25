import { formatINR } from '../utils/formatters';

export function AmortizationTable({ schedule = [] }) {
  if (!schedule.length) return null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
      <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm dark:divide-slate-800">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">Month</th>
            <th className="px-4 py-3">Opening Balance</th>
            <th className="px-4 py-3">EMI</th>
            <th className="px-4 py-3">Principal</th>
            <th className="px-4 py-3">Interest</th>
            <th className="px-4 py-3">Closing Balance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800/80 dark:bg-[#171926]">
          {schedule.map((row) => (
            <tr key={row.month} className="hover:bg-violet-50/40 dark:hover:bg-slate-800/40">
              <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                #{row.month}
              </td>
              <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                {formatINR(row.openingBalance)}
              </td>
              <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                {formatINR(row.emi)}
              </td>
              <td className="px-4 py-2.5 text-emerald-700 dark:text-emerald-400">
                {formatINR(row.principalPaid)}
              </td>
              <td className="px-4 py-2.5 text-rose-600 dark:text-rose-400">
                {formatINR(row.interestPaid)}
              </td>
              <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                {formatINR(row.closingBalance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
