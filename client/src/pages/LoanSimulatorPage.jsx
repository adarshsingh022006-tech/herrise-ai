import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookmarkPlus, Download, Scale, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { EMIInputSlider } from '../components/EMIInputSlider';
import { CurrencyInput } from '../components/CurrencyInput';
import { StatCard } from '../components/StatCard';
import { ChartCard } from '../components/ChartCard';
import { AmortizationTable } from '../components/AmortizationTable';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';
import { calculateEMILocal } from '../utils/financialClient';
import { downloadAmortizationPDF } from '../utils/pdfExport';
import { formatINR } from '../utils/formatters';

export default function LoanSimulatorPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const [principal, setPrincipal] = useState(50000);
  const [annualRate, setAnnualRate] = useState(12);
  const [tenureMonths, setTenureMonths] = useState(12);
  const [processingFee, setProcessingFee] = useState(500);
  const [scenarioName, setScenarioName] = useState('');
  const [savedScenarios, setSavedScenarios] = useState([]);
  const [compareIds, setCompareIds] = useState([]);
  const [saving, setSaving] = useState(false);

  const simulation = useMemo(
    () =>
      calculateEMILocal({
        principal,
        annualRate,
        tenureMonths,
        processingFee,
      }),
    [principal, annualRate, tenureMonths, processingFee]
  );

  const loadScenarios = async () => {
    try {
      const { data } = await api.get('/loans/scenarios');
      const list = data.scenarios || [];
      setSavedScenarios(list);
      setCompareIds(list.slice(0, 3).map((s) => s._id));
    } catch {
      // ignore initial load error if unauthenticated
    }
  };

  useEffect(() => {
    loadScenarios();
  }, []);

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    if (!scenarioName.trim()) {
      showToast('Enter a short label for this scenario (e.g., Steamer Option A).', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.post('/loans/scenarios', {
        name: scenarioName.trim(),
        principal,
        annualRate,
        tenureMonths,
        processingFee: Number(processingFee) || 0,
      });
      setScenarioName('');
      showToast('Illustrative scenario saved for comparison.');
      await loadScenarios();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScenario = async (id) => {
    try {
      await api.delete(`/loans/scenarios/${id}`);
      showToast('Scenario removed.', 'info');
      await loadScenarios();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) {
        showToast('You can compare up to 3 scenarios side-by-side.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const comparedScenarios = savedScenarios.filter((s) => compareIds.includes(s._id));

  return (
    <AppShell
      title={t('emi.title')}
      subtitle={t('emi.interestModel')}
      actions={
        <button
          type="button"
          onClick={() => downloadAmortizationPDF(simulation)}
          disabled={!simulation}
          className="btn-primary"
        >
          <Download className="h-4 w-4" />
          Download Repayment Schedule (PDF)
        </button>
      }
    >
      <DisclaimerBanner variant="warning" message={t('emi.disclaimer')} className="mb-6" />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="card-surface space-y-5 p-5 sm:p-6 lg:col-span-5">
          <h2 className="text-base font-bold">Calculator Inputs</h2>

          <EMIInputSlider
            id="emi-principal"
            label={t('emi.principal')}
            value={principal}
            onChange={setPrincipal}
            min={5000}
            max={500000}
            step={1000}
            prefix="₹"
          />

          <EMIInputSlider
            id="emi-rate"
            label={t('emi.annualRate')}
            value={annualRate}
            onChange={setAnnualRate}
            min={0}
            max={36}
            step={0.5}
            suffix="%"
          />

          <EMIInputSlider
            id="emi-tenure"
            label={t('emi.tenure')}
            value={tenureMonths}
            onChange={setTenureMonths}
            min={3}
            max={60}
            step={1}
            suffix=" mo"
          />

          <CurrencyInput
            id="emi-fee"
            label={t('emi.processingFee')}
            value={processingFee}
            onChange={(v) => setProcessingFee(Math.max(0, Number(v) || 0))}
            hint="Added separately to Total Including Fee; nominal rate above is not regulated APR."
          />

          <form onSubmit={handleSaveScenario} className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <label htmlFor="scenario-label" className="mb-1.5 block text-xs font-semibold">
              Save Scenario for Side-by-Side Comparison
            </label>
            <div className="flex gap-2">
              <input
                id="scenario-label"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="e.g., 12-Month Equipment Plan"
                className="input-field flex-1"
              />
              <button type="submit" disabled={saving} className="btn-secondary shrink-0">
                <BookmarkPlus className="h-4 w-4" />
                Save
              </button>
            </div>
          </form>
        </div>

        {/* Summary & Chart */}
        <div className="space-y-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              title={t('emi.monthlyEmi')}
              value={formatINR(simulation?.monthlyEmi || 0)}
              subtitle="Monthly reducing balance estimate"
              tone="violet"
            />
            <StatCard
              title={t('emi.totalInterest')}
              value={formatINR(simulation?.totalInterest || 0)}
              subtitle={`At ${annualRate}% nominal p.a.`}
              tone="coral"
            />
            <StatCard
              title={t('emi.totalRepayments')}
              value={formatINR(simulation?.totalScheduledRepayments || 0)}
              subtitle="Principal + total interest"
              tone="emerald"
            />
            <StatCard
              title={t('emi.totalWithFee')}
              value={formatINR(simulation?.totalAmountWithFee || 0)}
              subtitle={`Includes ${formatINR(processingFee)} entered fee`}
              tone="slate"
            />
          </div>

          <ChartCard
            title="Monthly Principal vs Interest Breakdown"
            subtitle="Notice how interest reduces as principal balance decreases each month"
          >
            {simulation?.schedule?.length ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={simulation.schedule}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="month" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Bar
                      dataKey="principalPaid"
                      name="Principal"
                      stackId="emi"
                      fill="#10b981"
                    />
                    <Bar
                      dataKey="interestPaid"
                      name="Interest"
                      stackId="emi"
                      fill="#7c3aed"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null}
          </ChartCard>
        </div>
      </div>

      {/* Compare Up to 3 Scenarios */}
      <div className="mt-6 card-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-violet-600" />
            <h2 className="text-base font-bold">Compare Up to 3 Illustrative Scenarios</h2>
          </div>
          <span className="text-xs text-slate-500">
            Select scenarios below to compare side-by-side
          </span>
        </div>

        {savedScenarios.length > 0 ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {savedScenarios.map((sc) => {
                const selected = compareIds.includes(sc._id);
                return (
                  <div
                    key={sc._id}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                      selected
                        ? 'border-violet-600 bg-violet-50 font-semibold text-violet-800 dark:bg-violet-950/60 dark:text-violet-200'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <button type="button" onClick={() => toggleCompare(sc._id)}>
                      {sc.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteScenario(sc._id)}
                      aria-label={`Delete ${sc.name}`}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {comparedScenarios.length > 0 && (
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {comparedScenarios.map((sc) => (
                  <div
                    key={sc._id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <h3 className="font-bold text-slate-900 dark:text-white">{sc.name}</h3>
                    <div className="mt-3 space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Principal</span>
                        <span className="font-semibold">{formatINR(sc.principal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Nominal Rate / Tenure</span>
                        <span className="font-semibold">
                          {sc.annualRate}% / {sc.tenureMonths}m
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Monthly EMI</span>
                        <span className="font-bold text-violet-700 dark:text-violet-300">
                          {formatINR(sc.monthlyEmi)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Total Interest</span>
                        <span className="font-semibold text-rose-600">
                          {formatINR(sc.totalInterest)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-1.5 dark:border-slate-700">
                        <span className="font-semibold">Total With Fee</span>
                        <span className="font-bold">{formatINR(sc.totalAmountWithFee)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Save scenarios from the calculator above to compare different amounts, rates, or tenures.
          </p>
        )}
      </div>

      {/* Full Amortization Table */}
      <div className="mt-6 space-y-3">
        <h2 className="text-lg font-bold">Illustrative Repayment Schedule</h2>
        <AmortizationTable schedule={simulation?.schedule || []} />
      </div>
    </AppShell>
  );
}
