import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookmarkPlus,
  Bot,
  Cpu,
  Database,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { CurrencyInput } from '../components/CurrencyInput';
import { EMIInputSlider } from '../components/EMIInputSlider';
import { StatCard } from '../components/StatCard';
import { ChartCard } from '../components/ChartCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';
import { formatINR } from '../utils/formatters';

const ASHA_PRESET = {
  title: 'Asha Kitchen Equipment Twin (₹30,000 Demo)',
  currentMonthlyRevenue: 48000,
  variableExpenses: 22000,
  fixedExpenses: 10000,
  extraInvestment: 30000,
  additionalMonthlyCosts: 1500,
  expectedSalesChangePercent: 25,
  forecastMonths: 6,
  optimisticDeltaPercent: 15,
  conservativeDeltaPercent: 15,
};

export default function BusinessDigitalTwinPage() {
  const { i18n } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(ASHA_PRESET);
  const [simulation, setSimulation] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [savedScenarios, setSavedScenarios] = useState([]);
  const [compareIds, setCompareIds] = useState([]);
  const [activeTableKey, setActiveTableKey] = useState('expected');
  const [loadingSim, setLoadingSim] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSaved = async () => {
    try {
      const { data } = await api.get('/business-twin/scenarios');
      const list = data.scenarios || [];
      setSavedScenarios(list);
      setCompareIds(list.slice(0, 3).map((s) => s._id));
    } catch {
      // ignore if initial load
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoadingSim(true);
      try {
        const lang = ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn'].includes(i18n.language)
          ? i18n.language
          : 'en';
        const { data } = await api.post('/business-twin/simulate', {
          ...form,
          language: lang,
          includeAiExplanation: true,
        });
        setSimulation(data.simulation);
        setExplanation(data.explanation);
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setLoadingSim(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [form, i18n.language]);

  const handlePullBaseline = async () => {
    try {
      const { data } = await api.get('/transactions/summary');
      const avg = data.summary?.averages;
      if (!avg || avg.monthlyIncome === 0) {
        showToast('No transaction history found yet. Using your entered inputs.', 'info');
        return;
      }
      const estFixed = Math.round(avg.monthlyExpense * 0.35);
      const estVariable = Math.max(0, avg.monthlyExpense - estFixed);
      setForm((prev) => ({
        ...prev,
        currentMonthlyRevenue: avg.monthlyIncome,
        variableExpenses: estVariable,
        fixedExpenses: estFixed,
      }));
      showToast('Pulled baseline monthly averages from your recorded ledger.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSaveScenario = async () => {
    setSaving(true);
    try {
      await api.post('/business-twin/scenarios', form);
      showToast('Business Digital Twin scenario saved!');
      await loadSaved();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScenario = async (id) => {
    try {
      await api.delete(`/business-twin/scenarios/${id}`);
      showToast('Scenario removed.', 'info');
      await loadSaved();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSendToGrowthPlanner = () => {
    navigate('/growth-planner', {
      state: {
        prefillFromTwin: {
          title: form.title,
          currentSalesVolume: 300,
          averageSaleValue:
            form.currentMonthlyRevenue > 0 ? Math.round(form.currentMonthlyRevenue / 300) : 150,
          operatingCosts: form.variableExpenses + form.fixedExpenses,
          expansionCost: form.extraInvestment,
          salesChangePercent: form.expectedSalesChangePercent,
          expenseChangePercent:
            form.variableExpenses + form.fixedExpenses > 0
              ? Math.round(
                  ((form.additionalMonthlyCosts +
                    form.variableExpenses * (form.expectedSalesChangePercent / 100)) /
                    (form.variableExpenses + form.fixedExpenses)) *
                    100
                )
              : 10,
          seasonalFluctuationPercent: form.conservativeDeltaPercent,
        },
      },
    });
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        showToast('You can compare up to 3 saved scenarios side-by-side.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const selectedTableScenario = simulation?.scenarios?.[activeTableKey];
  const comparedScenarios = savedScenarios.filter((s) => compareIds.includes(s._id));

  return (
    <AppShell
      title="AI Business Digital Twin"
      subtitle="Interactive what-if simulator showing deterministic Optimistic, Expected, and Conservative outcomes."
      actions={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handlePullBaseline} className="btn-secondary">
            <Database className="h-4 w-4" />
            Pull My Ledger Baseline
          </button>
          <button
            type="button"
            onClick={() => setForm(ASHA_PRESET)}
            className="btn-secondary"
          >
            <Sparkles className="h-4 w-4" />
            Asha ₹30k Demo
          </button>
          <button
            type="button"
            onClick={handleSaveScenario}
            disabled={saving}
            className="btn-primary"
          >
            <BookmarkPlus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Scenario'}
          </button>
        </div>
      }
    >
      <DisclaimerBanner
        className="mb-6"
        message="Deterministic educational what-if simulation based on your assumptions — never a prediction or guarantee of future profits. Sample figures for Asha Patil are fictional demo data."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-violet-600" />
            <h2 className="text-base font-bold">Digital Twin Inputs</h2>
          </div>

          <div>
            <label htmlFor="twin-title" className="mb-1 block text-xs font-semibold">
              Scenario Name
            </label>
            <input
              id="twin-title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="input-field"
            />
          </div>

          <CurrencyInput
            id="twin-rev"
            label="Current Avg Monthly Revenue"
            value={form.currentMonthlyRevenue}
            onChange={(v) =>
              setForm((p) => ({ ...p, currentMonthlyRevenue: Math.max(0, Number(v) || 0) }))
            }
          />

          <div className="grid grid-cols-2 gap-3">
            <CurrencyInput
              id="twin-var"
              label="Variable Expenses"
              value={form.variableExpenses}
              onChange={(v) =>
                setForm((p) => ({ ...p, variableExpenses: Math.max(0, Number(v) || 0) }))
              }
              hint="Scales with sales"
            />
            <CurrencyInput
              id="twin-fix"
              label="Fixed Expenses"
              value={form.fixedExpenses}
              onChange={(v) =>
                setForm((p) => ({ ...p, fixedExpenses: Math.max(0, Number(v) || 0) }))
              }
              hint="Rent, base bills"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <CurrencyInput
              id="twin-inv"
              label="Extra Investment"
              value={form.extraInvestment}
              onChange={(v) =>
                setForm((p) => ({ ...p, extraInvestment: Math.max(0, Number(v) || 0) }))
              }
            />
            <CurrencyInput
              id="twin-addcost"
              label="Addl. Monthly Costs"
              value={form.additionalMonthlyCosts}
              onChange={(v) =>
                setForm((p) => ({ ...p, additionalMonthlyCosts: Math.max(0, Number(v) || 0) }))
              }
            />
          </div>

          <EMIInputSlider
            id="twin-sales-sens"
            label="Expected Sales Change Sensitivity"
            value={form.expectedSalesChangePercent}
            onChange={(val) => setForm((p) => ({ ...p, expectedSalesChangePercent: val }))}
            min={-40}
            max={120}
            step={5}
            suffix="%"
          />

          <EMIInputSlider
            id="twin-months"
            label="Forecast Duration"
            value={form.forecastMonths}
            onChange={(val) => setForm((p) => ({ ...p, forecastMonths: val }))}
            min={3}
            max={24}
            step={1}
            suffix=" mo"
          />

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div>
              <label htmlFor="twin-opt" className="mb-1 block text-xs font-semibold">
                Optimistic Band (+%)
              </label>
              <input
                id="twin-opt"
                type="number"
                min={0}
                max={100}
                value={form.optimisticDeltaPercent}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    optimisticDeltaPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  }))
                }
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="twin-con" className="mb-1 block text-xs font-semibold">
                Conservative Band (-%)
              </label>
              <input
                id="twin-con"
                type="number"
                min={0}
                max={100}
                value={form.conservativeDeltaPercent}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    conservativeDeltaPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  }))
                }
                className="input-field"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSendToGrowthPlanner}
            className="btn-secondary w-full text-xs"
          >
            Open in Growth Planner
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: KPIs, Chart, Assumptions & AI Explanation */}
        <div className="space-y-6 lg:col-span-8">
          {simulation && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                  title="Optimistic Net / Mo"
                  value={formatINR(simulation.scenarios.optimistic.projectedMonthlyNetCashFlow)}
                  subtitle={
                    simulation.scenarios.optimistic.investmentRecovered
                      ? `Recovers investment ~Month ${simulation.scenarios.optimistic.breakEvenMonthInHorizon || 1}`
                      : `Not recovered in ${form.forecastMonths}m`
                  }
                  tone="emerald"
                />
                <StatCard
                  title="Expected Net / Mo"
                  value={formatINR(simulation.scenarios.expected.projectedMonthlyNetCashFlow)}
                  subtitle={
                    simulation.scenarios.expected.investmentRecovered
                      ? `Break-even ~${simulation.scenarios.expected.estimatedBreakEvenMonths ?? 0} mo`
                      : `Not recovered in ${form.forecastMonths}m`
                  }
                  tone="violet"
                />
                <StatCard
                  title="Conservative Net / Mo"
                  value={formatINR(simulation.scenarios.conservative.projectedMonthlyNetCashFlow)}
                  subtitle={
                    simulation.scenarios.conservative.investmentRecovered
                      ? `Recovers investment ~Month ${simulation.scenarios.conservative.breakEvenMonthInHorizon || 1}`
                      : `Not recovered in ${form.forecastMonths}m`
                  }
                  tone="coral"
                />
              </div>

              <ChartCard
                title={`Cumulative Net Cash Flow After ${formatINR(form.extraInvestment)} Investment`}
                subtitle={
                  loadingSim
                    ? 'Updating simulation...'
                    : 'Zero line shows when cumulative monthly net cash flow covers upfront investment'
                }
              >
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={simulation.chartTimeline}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="monthLabel" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Legend />
                      <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
                      <Line
                        type="monotone"
                        dataKey="optimisticCumulative"
                        name="Optimistic"
                        stroke="#10b981"
                        strokeWidth={2.5}
                      />
                      <Line
                        type="monotone"
                        dataKey="expectedCumulative"
                        name="Expected"
                        stroke="#7c3aed"
                        strokeWidth={2.5}
                      />
                      <Line
                        type="monotone"
                        dataKey="conservativeCumulative"
                        name="Conservative"
                        stroke="#f43f5e"
                        strokeWidth={2.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              {/* Educational Explanation + Explicit Assumptions Side-by-Side */}
              <div className="grid gap-4 md:grid-cols-2">
                {explanation && (
                  <div className="card-surface p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bot className="h-4 w-4 text-violet-600" />
                        <h3 className="text-sm font-bold">Plain-Language Explanation</h3>
                      </div>
                      <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        {explanation.mode === 'ai-guidance' ? 'AI Guidance' : 'Verified Math Summary'}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {explanation.explanation}
                    </p>
                  </div>
                )}

                <div className="card-surface p-5">
                  <h3 className="text-sm font-bold">Model Assumptions</h3>
                  <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {simulation.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Monthly Projection Table */}
              <div className="card-surface p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold">Monthly Cash-Flow Projection Table</h3>
                  <div className="flex gap-1.5">
                    {[
                      ['optimistic', 'Optimistic'],
                      ['expected', 'Expected'],
                      ['conservative', 'Conservative'],
                    ].map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setActiveTableKey(k)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          activeTableKey === k
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedTableScenario && (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                      <thead className="bg-slate-50 font-semibold dark:bg-slate-900/70">
                        <tr>
                          <th className="px-3 py-2.5">Month</th>
                          <th className="px-3 py-2.5">Projected Revenue</th>
                          <th className="px-3 py-2.5">Projected Expenses</th>
                          <th className="px-3 py-2.5">Monthly Net Cash Flow</th>
                          <th className="px-3 py-2.5">Cumulative Operating</th>
                          <th className="px-3 py-2.5">Net After Investment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedTableScenario.monthlySeries.map((row) => (
                          <tr key={row.month}>
                            <td className="px-3 py-2 font-semibold">{row.monthLabel}</td>
                            <td className="px-3 py-2">{formatINR(row.projectedRevenue)}</td>
                            <td className="px-3 py-2">{formatINR(row.projectedExpenses)}</td>
                            <td
                              className={`px-3 py-2 font-bold ${
                                row.projectedNetCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {formatINR(row.projectedNetCashFlow)}
                            </td>
                            <td className="px-3 py-2">{formatINR(row.cumulativeCashFlow)}</td>
                            <td
                              className={`px-3 py-2 font-bold ${
                                row.cumulativeAfterInvestment >= 0
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              {formatINR(row.cumulativeAfterInvestment)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Compare Saved Scenarios */}
      <div className="mt-6 card-surface p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-violet-600" />
          <h2 className="text-base font-bold">Compare Saved Digital Twin Scenarios</h2>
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
                      {sc.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteScenario(sc._id)}
                      aria-label={`Delete ${sc.title}`}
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
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900 dark:text-white">{sc.title}</h3>
                      {sc.provenance === 'demo' && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          Demo
                        </span>
                      )}
                    </div>
                    <div className="mt-3 space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Investment / Horizon</span>
                        <span className="font-semibold">
                          {formatINR(sc.extraInvestment)} / {sc.forecastMonths}m
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Expected Net / Mo</span>
                        <span className="font-bold text-violet-700 dark:text-violet-300">
                          {formatINR(sc.expectedMonthlyNetCashFlow)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Conservative Recovered?</span>
                        <span
                          className={`font-bold ${
                            sc.conservativeRecovered ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {sc.conservativeRecovered ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          title: sc.title,
                          currentMonthlyRevenue: sc.currentMonthlyRevenue,
                          variableExpenses: sc.variableExpenses,
                          fixedExpenses: sc.fixedExpenses,
                          extraInvestment: sc.extraInvestment,
                          additionalMonthlyCosts: sc.additionalMonthlyCosts || 0,
                          expectedSalesChangePercent: sc.expectedSalesChangePercent,
                          forecastMonths: sc.forecastMonths,
                          optimisticDeltaPercent: sc.optimisticDeltaPercent || 15,
                          conservativeDeltaPercent: sc.conservativeDeltaPercent || 15,
                        })
                      }
                      className="mt-3 text-xs font-bold text-violet-600 hover:underline"
                    >
                      Load into Simulator ↑
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Click &ldquo;Save Scenario&rdquo; above to save and compare multiple investment options.
          </p>
        )}
      </div>
    </AppShell>
  );
}
