import { useEffect, useState } from 'react';
import { Download, FileCheck2, Printer, RefreshCw, Share2 } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { FinancialPassportPreview } from '../components/FinancialPassportPreview';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/ToastProvider';
import { downloadFinancialPassportPDF } from '../utils/pdfExport';
import { formatDate, formatINR } from '../utils/formatters';

export default function PassportPage() {
  const { showToast } = useToast();
  const [passport, setPassport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingSnapshot, setSavingSnapshot] = useState(false);

  const loadPassport = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/passport');
      setPassport(data.passport);
      setHistory(data.history || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPassport();
  }, []);

  const handleSaveSnapshot = async () => {
    setSavingSnapshot(true);
    try {
      const { data } = await api.post('/passport/generate');
      setPassport(data.passport);
      showToast('Financial Passport snapshot saved to your history!');
      await loadPassport();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleShareSummary = async () => {
    if (!passport) return;
    const text = `Vyapaar AI — Self-Reported Business Summary (${passport.businessSnapshot?.businessName})\nPeriod: ${passport.reportPeriodLabel}\nAvg Monthly Sales: ${formatINR(passport.metrics?.avgMonthlyIncome)}\nAvg Monthly Expenses: ${formatINR(passport.metrics?.avgMonthlyExpense)}\nAvg Monthly Surplus: ${formatINR(passport.metrics?.avgMonthlySurplus)}\nDisclaimer: ${passport.disclaimer}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Vyapaar AI Financial Passport', text });
      } else {
        await navigator.clipboard.writeText(text);
        showToast('Self-reported summary copied to clipboard for your own sharing.', 'info');
      }
    } catch {
      showToast('Share cancelled.', 'info');
    }
  };

  return (
    <AppShell
      title="Reports & Financial Passport"
      subtitle="User-controlled financial summaries, cash-flow consistency reports, and downloadable PDF statements."
      actions={
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={savingSnapshot || loading}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${savingSnapshot ? 'animate-spin' : ''}`} />
            {savingSnapshot ? 'Saving...' : 'Save Snapshot'}
          </button>
          <button
            type="button"
            onClick={() => downloadFinancialPassportPDF(passport)}
            disabled={!passport}
            className="btn-primary"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!passport}
            className="btn-secondary"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            type="button"
            onClick={handleShareSummary}
            disabled={!passport}
            className="btn-secondary"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        </div>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="space-y-6">
          <FinancialPassportPreview passport={passport} />

          {history.length > 0 && (
            <div className="no-print card-surface p-5">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-bold">Saved Passport Snapshots</h3>
              </div>
              <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {history.map((snap) => (
                  <div key={snap._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {snap.reportPeriodLabel}
                      </span>{' '}
                      <span className="text-slate-500">({snap.dataProvenance})</span>
                    </div>
                    <div className="text-slate-500">
                      Avg Surplus: <strong>{formatINR(snap.metrics?.avgMonthlySurplus)}</strong> •{' '}
                      {formatDate(snap.generatedAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
