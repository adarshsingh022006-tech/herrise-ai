import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { CurrencyInput } from '../components/CurrencyInput';
import { EMIInputSlider } from '../components/EMIInputSlider';
import { ChartCard } from '../components/ChartCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';
import { formatINR } from '../utils/formatters';

export default function StressSimulatorPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    monthlySales: 48000,
    monthlyExpenses: 32000,
    householdObligations: 6000,
    existingDebtObligations: 0,
    proposedEmi: 4442,
    revenueDropPercent: 20,
    seasonalAdjustmentPercent: 0,
    savingsBuffer: 18500,
  });
  const [savedLoans, setSavedLoans] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.allSettled([api.get('/transactions/summary'), api.get('/loans/scenarios')]).then(
      ([sumRes, loanRes]) => {
        if (sumRes.status === 'fulfilled' && sumRes.value.data?.summary?.averages?.monthlyIncome > 0) {
          const avg = sumRes.value.data.summary.averages;
          setForm((prev) => ({
            ...prev,
            monthlySales: avg.monthlyIncome,
            monthlyExpenses: avg.monthlyExpense,
          }));
        }
        if (loanRes.status === 'fulfilled') {
          setSavedLoans(loanRes.value.data?.scenarios || []);
        }
      }
    );
  }, []);

  const runSimulation = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post('/loans/stress-simulate', payload);
      setResult(data.stress);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runSimulation(form);
    }, 220);
    return () => clearTimeout(timer);
  }, [form]);

  const updateField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: Math.max(0, Number(val) || 0) }));
  };

  return (
    <AppShell
      title="Repayment Stress Simulator"
      subtitle="Test how revenue dips or seasonal swings affect your monthly obligations."
    >
      <DisclaimerBanner
        className="mb-6"
        message="Educational stress test only. HerRise AI does not prescribe a universal safe borrowing percentage, evaluate lender eligibility, or recommend taking on debt."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-5">
          <h2 className="text-base font-bold">Cash-Flow & Obligation Inputs</h2>

          {savedLoans.length > 0 && (
            <div>
              <label htmlFor="prefill-emi" className="mb-1 block text-xs font-semibold">
                Load EMI from Saved Loan Scenario (Optional)
              </label>
              <select
                id="prefill-emi"
                onChange={(e) => {
                  const found = savedLoans.find((s) => s._id === e.target.value);
                  if (found) updateField('proposedEmi', found.monthlyEmi);
                }}
                className="input-field"
                defaultValue=""
              >
                <option value="" disabled>
                  Select a saved scenario...
                </option>
                {savedLoans.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({formatINR(s.monthlyEmi)}/mo)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <CurrencyInput
              id="st-sales"
              label="Current Monthly Sales"
              value={form.monthlySales}
              onChange={(v) => updateField('monthlySales', v)}
            />
            <CurrencyInput
              id="st-exp"
              label="Monthly Business Expenses"
              value={form.monthlyExpenses}
              onChange={(v) => updateField('monthlyExpenses', v)}
            />
            <CurrencyInput
              id="st-house"
              label="Household Obligations (Voluntary)"
              value={form.householdObligations}
              onChange={(v) => updateField('householdObligations', v)}
            />
            <CurrencyInput
              id="st-debt"
              label="Existing Monthly Debt (Voluntary)"
              value={form.existingDebtObligations}
              onChange={(v) => updateField('existingDebtObligations', v)}
            />
            <CurrencyInput
              id="st-emi"
              label="Selected Illustrative EMI"
              value={form.proposedEmi}
              onChange={(v) => updateField('proposedEmi', v)}
            />
            <CurrencyInput
              id="st-buf"
              label="Optional Savings Buffer"
              value={form.savingsBuffer}
              onChange={(v) => updateField('savingsBuffer', v)}
            />
          </div>

          <EMIInputSlider
            id="st-drop"
            label="Custom Revenue Reduction Scenario"
            value={form.revenueDropPercent}
            onChange={(val) => setForm((p) => ({ ...p, revenueDropPercent: val }))}
            min={0}
            max={60}
            step={5}
            suffix="%"
          />

          <EMIInputSlider
            id="st-season"
            label="Seasonal Fluctuation Adjustment"
            value={form.seasonalAdjustmentPercent}
            onChange={(val) => setForm((p) => ({ ...p, seasonalAdjustmentPercent: val }))}
            min={-30}
            max={30}
            step={5}
            suffix="%"
          />
        </div>

        <div className="space-y-6 lg:col-span-7">
          {result?.customScenario && (
            <div
              className={`rounded-2xl border p-5 ${
                result.customScenario.negativeCashFlowWarning
                  ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-100'
                  : result.customScenario.cashFlowStatus === 'tight'
                  ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-100'
              }`}
            >
              <div className="flex items-start gap-3">
                {result.customScenario.negativeCashFlowWarning ? (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                )}
                <div className="flex-1">
                  <h3 className="text-base font-bold">{result.customScenario.label}</h3>
                  <p className="mt-1 text-sm">
                    Estimated Monthly Surplus After Obligations & Illustrative EMI:{' '}
                    <strong className="text-lg">
                      {formatINR(result.customScenario.estimatedMonthlySurplusAfterObligations)}
                    </strong>
                  </p>
                  {result.customScenario.negativeCashFlowWarning && (
                    <p className="mt-1.5 text-xs font-semibold">
                      Negative cash-flow warning: Projected sales ({formatINR(result.customScenario.projectedSales)}) do not cover business costs, household/existing obligations, and this illustrative EMI.
                      {result.customScenario.bufferMonthsCovered !== null
                        ? ` Your entered savings buffer would cover ~${result.customScenario.bufferMonthsCovered} months of this shortfall.`
                        : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <ChartCard
            title="Side-by-Side Surplus Across Revenue Dip Scenarios"
            subtitle={loading ? 'Recalculating...' : '0%, 10%, 20%, and 30% revenue drop comparison'}
          >
            {result?.scenarios?.length ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.scenarios}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="revenueDropPercent" tickFormatter={(v) => `-${v}%`} fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <ReferenceLine y={0} stroke="#64748b" />
                    <Bar
                      dataKey="estimatedMonthlySurplusAfterObligations"
                      name="Surplus After Obligations"
                      fill="#7c3aed"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null}
          </ChartCard>

          {result?.scenarios && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 font-semibold dark:bg-slate-900/70">
                  <tr>
                    <th className="px-4 py-3">Scenario</th>
                    <th className="px-4 py-3">Projected Sales</th>
                    <th className="px-4 py-3">Surplus Before EMI</th>
                    <th className="px-4 py-3">Surplus After EMI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-[#171926]">
                  {result.scenarios.map((row) => (
                    <tr key={row.label}>
                      <td className="px-4 py-3 font-medium">{row.label}</td>
                      <td className="px-4 py-3">{formatINR(row.projectedSales)}</td>
                      <td className="px-4 py-3">{formatINR(row.surplusBeforeProposedEmi)}</td>
                      <td
                        className={`px-4 py-3 font-bold ${
                          row.estimatedMonthlySurplusAfterObligations < 0
                            ? 'text-rose-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {formatINR(row.estimatedMonthlySurplusAfterObligations)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {result?.assumptions && (
            <div className="card-surface p-4 text-xs text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">Assumptions Explained</p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {result.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
