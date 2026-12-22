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
  Landmark,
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

const LOAN_DECISION_PRESET = {
  title: '₹2,00,000 Business Expansion Loan Decision (Demo)',
  loanAmount: 200000,
  interestRate: 13,
  loanDurationMonths: 24,
  currentMonthlyIncome: 48000,
  monthlyOperatingExpenses: 32000,
  existingCommitments: 3000,
  expectedIncomeImpactPercent: 15,
  bestCaseDeltaPercent: 15,
  worstCaseDeltaPercent: 20,
  leanMonthDropPercent: 25,
  leanMonthsCount: 3,
};

const EQUIPMENT_PRESET = {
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

  const [mode, setMode] = useState('loan_decision');
  const [loanForm, setLoanForm] = useState(LOAN_DECISION_PRESET);
  const [equipForm, setEquipForm] = useState(EQUIPMENT_PRESET);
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
      // ignore initial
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
        if (mode === 'loan_decision') {
          const { data } = await api.post('/business-twin/simulate-loan', {
            ...loanForm,
            language: lang,
            includeAiExplanation: true,
          });
          setSimulation(data.simulation);
          setExplanation(data.explanation);
        } else {
          const { data } = await api.post('/business-twin/simulate', {
            ...equipForm,
            language: lang,
            includeAiExplanation: true,
          });
          setSimulation(data.simulation);
          setExplanation(data.explanation);
        }
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setLoadingSim(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [mode, loanForm, equipForm, i18n.language]);

  const handlePullBaseline = async () => {
    try {
      const { data } = await api.get('/transactions/summary');
      const avg = data.summary?.averages;
      if (!avg || avg.monthlyIncome === 0) {
        showToast('No transaction history found yet. Using entered inputs.', 'info');
        return;
      }
      if (mode === 'loan_decision') {
        setLoanForm((p) => ({
          ...p,
          currentMonthlyIncome: avg.monthlyIncome,
          monthlyOperatingExpenses: avg.monthlyExpense,
        }));
      } else {
        const estFixed = Math.round(avg.monthlyExpense * 0.35);
        const estVariable = Math.max(0, avg.monthlyExpense - estFixed);
        setEquipForm((p) => ({
          ...p,
          currentMonthlyRevenue: avg.monthlyIncome,
          variableExpenses: estVariable,
          fixedExpenses: estFixed,
        }));
      }
      showToast('Baseline figures pulled from your recorded ledger.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSaveScenario = async () => {
    setSaving(true);
    try {
      if (mode === 'loan_decision') {
        await api.post('/business-twin/scenarios', {
          ...loanForm,
          scenarioType: 'loan_decision',
        });
      } else {
        await api.post('/business-twin/scenarios', {
          ...equipForm,
          scenarioType: 'equipment_investment',
        });
      }
      showToast('Financial Decision Twin scenario saved!');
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

  const comparedScenarios = savedScenarios.filter((s) => compareIds.includes(s._id));
  const isLoanMode = mode === 'loan_decision';
  const loanScens = isLoanMode ? simulation?.scenarios : null;
  const equipScens = !isLoanMode ? simulation?.scenarios : null;
  const selectedEquipTable = equipScens?.[activeTableKey];

  return (
    <AppShell
      title="Financial Decision Twin"
      subtitle="Flagship simulator: compare Best-case, Normal-case, and Worst-case outcomes before borrowing or investing."
      actions={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handlePullBaseline} className="btn-secondary">
            <Database className="h-4 w-4" />
            Pull Ledger Baseline
          </button>
          <button
            type="button"
            onClick={() =>
              isLoanMode ? setLoanForm(LOAN_DECISION_PRESET) : setEquipForm(EQUIPMENT_PRESET)
            }
            className="btn-secondary"
          >
            <Sparkles className="h-4 w-4" />
            {isLoanMode ? '₹2L Loan Demo' : '₹30k Equipment Demo'}
          </button>
          <button type="button" onClick={handleSaveScenario} disabled={saving} className="btn-primary">
            <BookmarkPlus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Scenario'}
          </button>
        </div>
      }
    >
      <DisclaimerBanner
        className="mb-6"
        message="All outputs are estimates based strictly on user-provided assumptions. Vyapaar AI does not guarantee business success, loan approval, or repayment capacity."
      />

      {/* Mode Switcher */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode('loan_decision')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            isLoanMode
              ? 'bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          <Landmark className="h-4 w-4" />
          Loan Decision Twin (e.g., ₹2,00,000 Loan)
        </button>
        <button
          type="button"
          onClick={() => setMode('equipment_investment')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            !isLoanMode
              ? 'bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          <Cpu className="h-4 w-4" />
          Equipment / Capital Investment Twin
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs */}
        {isLoanMode ? (
          <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-4">
            <h2 className="text-base font-bold">Loan &amp; Cash-Flow Inputs</h2>
            <div>
              <label htmlFor="ldt-title" className="mb-1 block text-xs font-semibold">
                Decision Label
              </label>
              <input
                id="ldt-title"
                value={loanForm.title}
                onChange={(e) => setLoanForm((p) => ({ ...p, title: e.target.value }))}
                className="input-field"
              />
            </div>

            <CurrencyInput
              id="ldt-amt"
              label="Loan Amount"
              value={loanForm.loanAmount}
              onChange={(v) =>
                setLoanForm((p) => ({ ...p, loanAmount: Math.max(1000, Number(v) || 1000) }))
              }
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ldt-rate" className="mb-1 block text-xs font-semibold">
                  Interest Rate (% p.a.)
                </label>
                <input
                  id="ldt-rate"
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={loanForm.interestRate}
                  onChange={(e) =>
                    setLoanForm((p) => ({
                      ...p,
                      interestRate: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                    }))
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="ldt-dur" className="mb-1 block text-xs font-semibold">
                  Duration (Months)
                </label>
                <input
                  id="ldt-dur"
                  type="number"
                  min={1}
                  max={120}
                  value={loanForm.loanDurationMonths}
                  onChange={(e) =>
                    setLoanForm((p) => ({
                      ...p,
                      loanDurationMonths: Math.max(1, Math.min(120, Number(e.target.value) || 1)),
                    }))
                  }
                  className="input-field"
                />
              </div>
            </div>

            <CurrencyInput
              id="ldt-inc"
              label="Current Monthly Business Income"
              value={loanForm.currentMonthlyIncome}
              onChange={(v) =>
                setLoanForm((p) => ({ ...p, currentMonthlyIncome: Math.max(0, Number(v) || 0) }))
              }
            />
            <CurrencyInput
              id="ldt-opex"
              label="Monthly Operating Expenses"
              value={loanForm.monthlyOperatingExpenses}
              onChange={(v) =>
                setLoanForm((p) => ({ ...p, monthlyOperatingExpenses: Math.max(0, Number(v) || 0) }))
              }
            />
            <CurrencyInput
              id="ldt-comm"
              label="Existing Monthly Commitments"
              value={loanForm.existingCommitments}
              onChange={(v) =>
                setLoanForm((p) => ({ ...p, existingCommitments: Math.max(0, Number(v) || 0) }))
              }
            />

            <EMIInputSlider
              id="ldt-impact"
              label="Expected Business Income Change (%)"
              value={loanForm.expectedIncomeImpactPercent}
              onChange={(val) => setLoanForm((p) => ({ ...p, expectedIncomeImpactPercent: val }))}
              min={-30}
              max={100}
              step={5}
              suffix="%"
            />

            <EMIInputSlider
              id="ldt-lean"
              label="Seasonal Off-Season Drop (%)"
              value={loanForm.leanMonthDropPercent}
              onChange={(val) => setLoanForm((p) => ({ ...p, leanMonthDropPercent: val }))}
              min={0}
              max={60}
              step={5}
              suffix="%"
            />

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div>
                <label className="mb-1 block text-xs font-semibold">Best-Case (+%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={loanForm.bestCaseDeltaPercent}
                  onChange={(e) =>
                    setLoanForm((p) => ({
                      ...p,
                      bestCaseDeltaPercent: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Worst-Case (-%)</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={loanForm.worstCaseDeltaPercent}
                  onChange={(e) =>
                    setLoanForm((p) => ({
                      ...p,
                      worstCaseDeltaPercent: Math.max(0, Math.min(80, Number(e.target.value) || 0)),
                    }))
                  }
                  className="input-field"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-4">
            <h2 className="text-base font-bold">Investment &amp; Expense Inputs</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold">Scenario Name</label>
              <input
                value={equipForm.title}
                onChange={(e) => setEquipForm((p) => ({ ...p, title: e.target.value }))}
                className="input-field"
              />
            </div>
            <CurrencyInput
              id="eq-rev"
              label="Current Avg Monthly Revenue"
              value={equipForm.currentMonthlyRevenue}
              onChange={(v) =>
                setEquipForm((p) => ({ ...p, currentMonthlyRevenue: Math.max(0, Number(v) || 0) }))
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <CurrencyInput
                id="eq-var"
                label="Variable Expenses"
                value={equipForm.variableExpenses}
                onChange={(v) =>
                  setEquipForm((p) => ({ ...p, variableExpenses: Math.max(0, Number(v) || 0) }))
                }
              />
              <CurrencyInput
                id="eq-fix"
                label="Fixed Expenses"
                value={equipForm.fixedExpenses}
                onChange={(v) =>
                  setEquipForm((p) => ({ ...p, fixedExpenses: Math.max(0, Number(v) || 0) }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <CurrencyInput
                id="eq-inv"
                label="Extra Investment"
                value={equipForm.extraInvestment}
                onChange={(v) =>
                  setEquipForm((p) => ({ ...p, extraInvestment: Math.max(0, Number(v) || 0) }))
                }
              />
              <CurrencyInput
                id="eq-add"
                label="Addl. Monthly Costs"
                value={equipForm.additionalMonthlyCosts}
                onChange={(v) =>
                  setEquipForm((p) => ({ ...p, additionalMonthlyCosts: Math.max(0, Number(v) || 0) }))
                }
              />
            </div>
            <EMIInputSlider
              id="eq-sens"
              label="Expected Sales Change (%)"
              value={equipForm.expectedSalesChangePercent}
              onChange={(val) => setEquipForm((p) => ({ ...p, expectedSalesChangePercent: val }))}
              min={-40}
              max={120}
              step={5}
              suffix="%"
            />
            <EMIInputSlider
              id="eq-mo"
              label="Forecast Duration (Months)"
              value={equipForm.forecastMonths}
              onChange={(val) => setEquipForm((p) => ({ ...p, forecastMonths: val }))}
              min={3}
              max={24}
              step={1}
              suffix=" mo"
            />
            <button
              type="button"
              onClick={() =>
                navigate('/growth-planner', {
                  state: {
                    prefillFromTwin: {
                      title: equipForm.title,
                      currentSalesVolume: 300,
                      averageSaleValue: Math.round((equipForm.currentMonthlyRevenue || 45000) / 300),
                      operatingCosts: equipForm.variableExpenses + equipForm.fixedExpenses,
                      expansionCost: equipForm.extraInvestment,
                      salesChangePercent: equipForm.expectedSalesChangePercent,
                      expenseChangePercent: 12,
                      seasonalFluctuationPercent: equipForm.conservativeDeltaPercent,
                    },
                  },
                })
              }
              className="btn-secondary w-full text-xs"
            >
              Open in Growth Planner
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Right Outputs */}
        <div className="space-y-6 lg:col-span-8">
          {isLoanMode && loanScens && simulation?.loanSummary && (
            <>
              {/* Loan Totals Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                  title="Estimated Monthly EMI"
                  value={formatINR(simulation.loanSummary.estimatedEmi)}
                  subtitle={`${loanForm.interestRate}% p.a. • ${loanForm.loanDurationMonths} months`}
                  tone="violet"
                />
                <StatCard
                  title="Estimated Total Repayment"
                  value={formatINR(simulation.loanSummary.totalRepayment)}
                  subtitle={`Includes ${formatINR(simulation.loanSummary.totalInterest)} interest`}
                  tone="slate"
                />
                <StatCard
                  title="Current Surplus (Before New EMI)"
                  value={formatINR(simulation.loanSummary.baselineSurplusBeforeNewEmi)}
                  subtitle="Income minus op. costs & commitments"
                  tone="emerald"
                />
              </div>

              {/* Best / Normal / Worst Decision Cards */}
              <div className="grid gap-4 md:grid-cols-3">
                {[loanScens.best, loanScens.normal, loanScens.worst].map((sc) => (
                  <div
                    key={sc.key}
                    className={`card-surface border-2 p-4 ${
                      sc.affordabilityTone === 'coral'
                        ? 'border-rose-300 dark:border-rose-900/60'
                        : sc.affordabilityTone === 'amber'
                        ? 'border-amber-300 dark:border-amber-900/60'
                        : 'border-emerald-300 dark:border-emerald-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">{sc.label}</span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {sc.incomeChangePercent >= 0 ? '+' : ''}
                        {sc.incomeChangePercent}% inc
                      </span>
                    </div>
                    <p
                      className={`mt-2 text-2xl font-extrabold ${
                        sc.estimatedMonthlyCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatINR(sc.estimatedMonthlyCashFlow)}/mo
                    </p>
                    <span
                      className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        sc.affordabilityTone === 'coral'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : sc.affordabilityTone === 'amber'
                          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {sc.affordabilityIndicator}
                    </span>
                    <div className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800">
                      <div className="flex justify-between">
                        <span>Est. Income</span>
                        <strong>{formatINR(sc.projectedMonthlyIncome)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>OpEx + Commitments</span>
                        <strong>{formatINR(sc.monthlyOperatingExpenses + sc.existingCommitments)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Estimated EMI</span>
                        <strong>{formatINR(sc.estimatedEmi)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <ChartCard
                title="Cumulative Cash-Flow Trajectory Across Loan Scenarios"
                subtitle={loadingSim ? 'Recalculating...' : '12-month estimated cumulative cash flow after EMI & commitments'}
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={simulation.chartTimeline}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="monthLabel" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Legend />
                      <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
                      <Line type="monotone" dataKey="bestCashFlow" name="Best-Case" stroke="#10b981" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="normalCashFlow" name="Normal-Case" stroke="#2563eb" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="worstCashFlow" name="Worst-Case" stroke="#f43f5e" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              {simulation.seasonalResilience && (
                <div className="card-surface p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Seasonal Off-Season Survival Check ({simulation.seasonalResilience.leanMonthsCount} Slow Months @ -{simulation.seasonalResilience.leanMonthDropPercent}% Sales)
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Checks if your business can cover EMI during monsoon or festival slowdowns without running negative.
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        simulation.seasonalResilience.leanMonthlyCashFlow < 0
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      Lean-Month Cash Flow: {formatINR(simulation.seasonalResilience.leanMonthlyCashFlow)}/mo
                    </span>
                  </div>
                  <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                      <p className="text-slate-500">Lean-Month Income</p>
                      <p className="mt-1 font-bold text-slate-900 dark:text-white">
                        {formatINR(simulation.seasonalResilience.leanMonthlyIncome)}/mo
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                      <p className="text-slate-500">Shortfall per Slow Month</p>
                      <p className="mt-1 font-bold text-rose-600 dark:text-rose-400">
                        {formatINR(simulation.seasonalResilience.shortfallPerLeanMonth)}/mo
                      </p>
                    </div>
                    <div className="rounded-xl bg-blue-50/70 p-3 dark:bg-blue-950/40">
                      <p className="text-blue-700 dark:text-blue-300">Suggested Emergency Buffer</p>
                      <p className="mt-1 font-extrabold text-blue-900 dark:text-blue-100">
                        {formatINR(simulation.seasonalResilience.recommendedEmergencyBuffer)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {!isLoanMode && equipScens && simulation && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard
                  title="Optimistic Net / Mo"
                  value={formatINR(equipScens.optimistic.projectedMonthlyNetCashFlow)}
                  subtitle={
                    equipScens.optimistic.investmentRecovered
                      ? `Recovers ~Month ${equipScens.optimistic.breakEvenMonthInHorizon || 1}`
                      : `Not recovered in ${equipForm.forecastMonths}m`
                  }
                  tone="emerald"
                />
                <StatCard
                  title="Expected Net / Mo"
                  value={formatINR(equipScens.expected.projectedMonthlyNetCashFlow)}
                  subtitle={
                    equipScens.expected.investmentRecovered
                      ? `Break-even ~${equipScens.expected.estimatedBreakEvenMonths ?? 0} mo`
                      : `Not recovered in ${equipForm.forecastMonths}m`
                  }
                  tone="violet"
                />
                <StatCard
                  title="Conservative Net / Mo"
                  value={formatINR(equipScens.conservative.projectedMonthlyNetCashFlow)}
                  subtitle={
                    equipScens.conservative.investmentRecovered
                      ? `Recovers ~Month ${equipScens.conservative.breakEvenMonthInHorizon || 1}`
                      : `Not recovered in ${equipForm.forecastMonths}m`
                  }
                  tone="coral"
                />
              </div>

              <ChartCard
                title={`Cumulative Cash Flow After ${formatINR(equipForm.extraInvestment)} Investment`}
                subtitle={loadingSim ? 'Updating...' : 'Zero line shows investment recovery threshold'}
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={simulation.chartTimeline}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="monthLabel" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Legend />
                      <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
                      <Line type="monotone" dataKey="optimisticCumulative" name="Optimistic" stroke="#10b981" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="expectedCumulative" name="Expected" stroke="#2563eb" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="conservativeCumulative" name="Conservative" stroke="#f43f5e" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              {selectedEquipTable && (
                <div className="card-surface p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">Monthly Projection Table</h3>
                    <div className="flex gap-1.5">
                      {[
                        ['optimistic', 'Optimistic'],
                        ['expected', 'Expected'],
                        ['conservative', 'Conservative'],
                      ].map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setActiveTableKey(k)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            activeTableKey === k
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                      <thead className="bg-slate-50 font-semibold dark:bg-slate-900/70">
                        <tr>
                          <th className="px-3 py-2">Month</th>
                          <th className="px-3 py-2">Revenue</th>
                          <th className="px-3 py-2">Expenses</th>
                          <th className="px-3 py-2">Monthly Net</th>
                          <th className="px-3 py-2">After Investment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedEquipTable.monthlySeries.map((r) => (
                          <tr key={r.month}>
                            <td className="px-3 py-2 font-semibold">{r.monthLabel}</td>
                            <td className="px-3 py-2">{formatINR(r.projectedRevenue)}</td>
                            <td className="px-3 py-2">{formatINR(r.projectedExpenses)}</td>
                            <td className="px-3 py-2 font-bold text-emerald-600">
                              {formatINR(r.projectedNetCashFlow)}
                            </td>
                            <td className="px-3 py-2 font-bold">{formatINR(r.cumulativeAfterInvestment)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* AI Explanation & Assumptions Side-by-Side */}
          {simulation && (
            <div className="grid gap-4 md:grid-cols-2">
              {explanation && (
                <div className="card-surface p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-blue-600" />
                      <h3 className="text-sm font-bold">AI Scenario Interpretation</h3>
                    </div>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {explanation.mode === 'ai-guidance' ? 'AI Guidance' : 'Verified Math Summary'}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {explanation.explanation}
                  </p>
                </div>
              )}

              <div className="card-surface p-5">
                <h3 className="text-sm font-bold">Assumptions &amp; Limitations</h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {simulation.assumptions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compare Saved Scenarios */}
      <div className="mt-6 card-surface p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold">Compare Saved Decision Twin Scenarios</h2>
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
                        ? 'border-blue-600 bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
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
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                        {sc.scenarioType === 'loan_decision' ? 'Loan' : 'Equipment'}
                      </span>
                    </div>
                    {sc.scenarioType === 'loan_decision' ? (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Loan / Tenure</span>
                          <span className="font-semibold">
                            {formatINR(sc.loanAmount)} / {sc.loanDurationMonths}m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Estimated EMI</span>
                          <span className="font-bold text-blue-700 dark:text-blue-300">
                            {formatINR(sc.estimatedEmi)}/mo
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Normal / Worst Cash Flow</span>
                          <span className="font-bold">
                            {formatINR(sc.normalMonthlyCashFlow)} / {formatINR(sc.worstMonthlyCashFlow)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Investment / Horizon</span>
                          <span className="font-semibold">
                            {formatINR(sc.extraInvestment)} / {sc.forecastMonths}m
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Expected Net / Mo</span>
                          <span className="font-bold text-emerald-600">
                            {formatINR(sc.expectedMonthlyNetCashFlow)}
                          </span>
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (sc.scenarioType === 'loan_decision') {
                          setMode('loan_decision');
                          setLoanForm({
                            title: sc.title,
                            loanAmount: sc.loanAmount,
                            interestRate: sc.interestRate,
                            loanDurationMonths: sc.loanDurationMonths,
                            currentMonthlyIncome: sc.currentMonthlyIncome,
                            monthlyOperatingExpenses: sc.monthlyOperatingExpenses,
                            existingCommitments: sc.existingCommitments || 0,
                            expectedIncomeImpactPercent: sc.expectedIncomeImpactPercent ?? 10,
                            bestCaseDeltaPercent: 15,
                            worstCaseDeltaPercent: 20,
                          });
                        } else {
                          setMode('equipment_investment');
                          setEquipForm({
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
                          });
                        }
                      }}
                      className="mt-3 text-xs font-bold text-blue-600 hover:underline"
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
            Click &ldquo;Save Scenario&rdquo; above to compare multiple borrowing or expansion scenarios.
          </p>
        )}
      </div>
    </AppShell>
  );
}
