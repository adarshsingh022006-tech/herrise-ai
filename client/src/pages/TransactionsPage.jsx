import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileUp, Filter, Plus, Search, Wallet } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { StatCard } from '../components/StatCard';
import { ChartCard } from '../components/ChartCard';
import { TransactionTable } from '../components/TransactionTable';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { VoiceBookkeepingPanel } from '../components/VoiceBookkeepingPanel';
import { useToast } from '../components/ToastProvider';
import {
  exportTransactionsCSV,
  formatINR,
  TRANSACTION_CATEGORY_OPTIONS,
} from '../utils/formatters';

const txSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  type: z.enum(['income', 'expense']),
  amount: z.coerce
    .number()
    .positive('Amount must be greater than zero')
    .max(100000000, 'Amount is too large'),
  category: z.string().min(1, 'Category is required'),
  notes: z.string().max(300).optional(),
});

export default function TransactionsPage() {
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingTx, setEditingTx] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Experimental receipt helper (explicit manual confirmation required)
  const [receiptDraft, setReceiptDraft] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(txSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      type: 'income',
      amount: '',
      category: 'sales',
      notes: '',
    },
  });

  const selectedType = watch('type');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [txRes, sumRes] = await Promise.all([
        api.get('/transactions'),
        api.get('/transactions/summary'),
      ]);
      setTransactions(txRes.data.transactions || []);
      setSummary(sumRes.data.summary);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (filterCategory !== 'all' && tx.category !== filterCategory) return false;
      const d = new Date(tx.date);
      const txDate = Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
      if (startDate && txDate < startDate) return false;
      if (endDate && txDate > endDate) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          (tx.notes || '').toLowerCase().includes(q) ||
          (tx.category || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [transactions, filterType, filterCategory, startDate, endDate, search]);

  const onSubmit = async (values) => {
    try {
      if (editingTx) {
        await api.patch(`/transactions/${editingTx._id}`, values);
        showToast('Transaction updated!');
        setEditingTx(null);
      } else {
        await api.post('/transactions', values);
        showToast('Transaction recorded!');
      }
      reset({
        date: new Date().toISOString().slice(0, 10),
        type: 'income',
        amount: '',
        category: 'sales',
        notes: '',
      });
      await fetchData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleEdit = (tx) => {
    setEditingTx(tx);
    reset({
      date: new Date(tx.date).toISOString().slice(0, 10),
      type: tx.type,
      amount: tx.amount,
      category: tx.category,
      notes: tx.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/transactions/${id}`);
      showToast('Transaction deleted.', 'info');
      await fetchData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleReceiptSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Honest experimental notice: no fake OCR success claim
    setReceiptDraft({
      fileName: file.name,
      noteSuggestion: `Receipt attached (${file.name}) — please type and confirm exact ₹ amount below`,
    });
  };

  const applyReceiptDraft = () => {
    if (!receiptDraft) return;
    setValue('type', 'expense');
    setValue('category', 'stock_materials');
    setValue('notes', receiptDraft.noteSuggestion);
    setReceiptDraft(null);
    showToast('Draft prefilled. Enter the verified ₹ amount and save.', 'info');
  };

  const availableCategories = TRANSACTION_CATEGORY_OPTIONS.filter(
    (c) => c.type === 'both' || c.type === selectedType
  );

  return (
    <AppShell
      title="Income & Expense Manager"
      subtitle="Log sales and costs, filter history, and export CSV records."
      actions={
        <button
          type="button"
          onClick={() => exportTransactionsCSV(filteredTransactions)}
          disabled={!filteredTransactions.length}
          className="btn-secondary"
        >
          <Download className="h-4 w-4" />
          Export CSV ({filteredTransactions.length})
        </button>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          {/* Voice-to-Finance AI Bookkeeping */}
          <VoiceBookkeepingPanel onTransactionsSaved={fetchData} />

          {/* Summary Stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Recorded Income"
              value={formatINR(summary?.totals?.totalIncome || 0)}
              subtitle={`${summary?.totals?.transactionCount || 0} total entries`}
              tone="emerald"
            />
            <StatCard
              title="Total Recorded Expenses"
              value={formatINR(summary?.totals?.totalExpense || 0)}
              subtitle="Across all logged months"
              tone="coral"
            />
            <StatCard
              title="Cumulative Net Surplus"
              value={formatINR(summary?.totals?.totalSurplus || 0)}
              subtitle="Sales minus recorded business expenses"
              tone="violet"
            />
          </div>

          {/* Form + Monthly Chart */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-surface p-5 sm:p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">
                  {editingTx ? 'Edit Transaction' : 'Add Income or Expense'}
                </h2>
                {editingTx && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTx(null);
                      reset({
                        date: new Date().toISOString().slice(0, 10),
                        type: 'income',
                        amount: '',
                        category: 'sales',
                        notes: '',
                      });
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="tx-date" className="mb-1 block text-xs font-semibold">
                      Date
                    </label>
                    <input id="tx-date" type="date" {...register('date')} className="input-field" />
                    {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="tx-type" className="mb-1 block text-xs font-semibold">
                      Type
                    </label>
                    <select
                      id="tx-type"
                      {...register('type')}
                      onChange={(e) => {
                        setValue('type', e.target.value);
                        setValue('category', e.target.value === 'income' ? 'sales' : 'stock_materials');
                      }}
                      className="input-field"
                    >
                      <option value="income">Income (+)</option>
                      <option value="expense">Expense (-)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="tx-amount" className="mb-1 block text-xs font-semibold">
                      Amount (₹)
                    </label>
                    <input
                      id="tx-amount"
                      type="number"
                      step="1"
                      min="1"
                      {...register('amount')}
                      placeholder="e.g., 1500"
                      className="input-field"
                    />
                    {errors.amount && (
                      <p className="mt-1 text-xs text-rose-600">{errors.amount.message}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="tx-category" className="mb-1 block text-xs font-semibold">
                      Category
                    </label>
                    <select id="tx-category" {...register('category')} className="input-field">
                      {availableCategories.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="tx-notes" className="mb-1 block text-xs font-semibold">
                    Notes (Optional)
                  </label>
                  <input
                    id="tx-notes"
                    {...register('notes')}
                    placeholder="e.g., Weekly vegetable stock or catering advance"
                    className="input-field"
                  />
                </div>

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                  <Plus className="h-4 w-4" />
                  {isSubmitting
                    ? 'Saving...'
                    : editingTx
                    ? 'Update Entry'
                    : 'Save Transaction'}
                </button>
              </form>

              {/* Experimental Receipt Upload */}
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Receipt Attachment (Experimental)
                  </span>
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Manual Confirm
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Automated OCR is not active in this prototype. Attach a receipt to prefill a note, then confirm the exact ₹ amount yourself.
                </p>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <FileUp className="h-3.5 w-3.5" />
                  Choose Receipt Image
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleReceiptSelect}
                    className="hidden"
                  />
                </label>
                {receiptDraft && (
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-white p-2 dark:bg-slate-800">
                    <span className="truncate font-medium">{receiptDraft.fileName}</span>
                    <button
                      type="button"
                      onClick={applyReceiptDraft}
                      className="shrink-0 font-bold text-violet-600 hover:underline"
                    >
                      Prefill & Confirm
                    </button>
                  </div>
                )}
              </div>
            </div>

            <ChartCard
              className="lg:col-span-7"
              title="Monthly Cash-Flow Overview"
              subtitle="Updates immediately after adding, editing, or deleting entries"
            >
              {summary?.monthlySeries?.length ? (
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon={Wallet}
                  title="No entries recorded yet"
                  description="Use the form on the left to add your first business transaction."
                />
              )}
            </ChartCard>
          </div>

          {/* Filter Bar */}
          <div className="card-surface p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes or category..."
                  aria-label="Search transactions"
                  className="input-field pl-9"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                aria-label="Filter by type"
                className="input-field"
              >
                <option value="all">All Types</option>
                <option value="income">Income Only</option>
                <option value="expense">Expenses Only</option>
              </select>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                aria-label="Filter by category"
                className="input-field"
              >
                <option value="all">All Categories</option>
                {TRANSACTION_CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="Start date"
                  className="input-field text-xs"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="End date"
                  className="input-field text-xs"
                />
              </div>
            </div>
          </div>

          {/* Transaction List */}
          {filteredTransactions.length ? (
            <TransactionTable
              transactions={filteredTransactions}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ) : (
            <EmptyState
              icon={Filter}
              title="No matching transactions"
              description="Try clearing your search or date filters, or add a new entry above."
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
