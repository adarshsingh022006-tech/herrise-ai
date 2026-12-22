export function formatINR(value) {
  const num = Number(value) || 0;
  const abs = Math.abs(Math.round(num)).toLocaleString('en-IN');
  return num < 0 ? `-₹${abs}` : `₹${abs}`;
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const BUSINESS_CATEGORIES = [
  { value: 'tiffin_service', label: 'Tiffin & Home Food Service' },
  { value: 'tailoring', label: 'Tailoring & Boutique' },
  { value: 'beauty_services', label: 'Beauty & Parlour Services' },
  { value: 'homemade_products', label: 'Homemade Products & Crafts' },
  { value: 'local_retail', label: 'Local Retail / Kirana' },
  { value: 'small_services', label: 'Small Local Services' },
  { value: 'other', label: 'Other Micro-Enterprise' },
];

export const TRANSACTION_CATEGORY_OPTIONS = [
  { value: 'sales', label: 'Sales & Orders', type: 'income' },
  { value: 'stock_materials', label: 'Stock & Raw Materials', type: 'expense' },
  { value: 'rent', label: 'Shop / Space Rent', type: 'expense' },
  { value: 'utilities', label: 'Utilities (Gas, Electricity, Water)', type: 'expense' },
  { value: 'transportation', label: 'Transportation & Delivery', type: 'expense' },
  { value: 'marketing', label: 'Marketing & Packaging', type: 'expense' },
  { value: 'salaries', label: 'Helper Stipend / Salaries', type: 'expense' },
  { value: 'misc', label: 'Miscellaneous', type: 'both' },
];

export function getCategoryLabel(key) {
  const found =
    TRANSACTION_CATEGORY_OPTIONS.find((c) => c.value === key) ||
    BUSINESS_CATEGORIES.find((b) => b.value === key);
  return found ? found.label : key;
}

export const EXPERTISE_LABELS = {
  budgeting: 'Budgeting',
  bookkeeping: 'Bookkeeping',
  microbusiness_growth: 'Microbusiness Growth',
  financial_education: 'Financial Education',
};

export function exportTransactionsCSV(transactions = []) {
  const headers = ['Date', 'Type', 'Category', 'Amount (INR)', 'Provenance', 'Notes'];
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = transactions.map((t) => [
    new Date(t.date).toISOString().slice(0, 10),
    t.type,
    getCategoryLabel(t.category),
    t.amount,
    t.provenance || 'self-reported',
    t.notes || '',
  ]);
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\r\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `vyapaar-ai-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
