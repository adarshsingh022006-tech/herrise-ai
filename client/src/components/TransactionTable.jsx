import { Edit2, Trash2 } from 'lucide-react';
import { formatDate, formatINR, getCategoryLabel } from '../utils/formatters';

export function TransactionTable({ transactions = [], onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
      <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm dark:divide-slate-800">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Notes</th>
            <th className="px-4 py-3">Source</th>
            <th className="px-4 py-3 text-right">Amount</th>
            {(onEdit || onDelete) && <th className="px-4 py-3 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800/80 dark:bg-[#171926]">
          {transactions.map((tx) => {
            const isIncome = tx.type === 'income';
            return (
              <tr key={tx._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                  {formatDate(tx.date)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isIncome
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {isIncome ? 'Income' : 'Expense'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                  {getCategoryLabel(tx.category)}
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-slate-500 dark:text-slate-400">
                  {tx.notes || '—'}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tx.provenance === 'demo' ? 'Sample Demo' : 'Self-reported'}
                  </span>
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-3 text-right font-bold ${
                    isIncome
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {formatINR(tx.amount)}
                </td>
                {(onEdit || onDelete) && (
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          aria-label="Edit transaction"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-slate-800"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(tx._id)}
                          aria-label="Delete transaction"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
