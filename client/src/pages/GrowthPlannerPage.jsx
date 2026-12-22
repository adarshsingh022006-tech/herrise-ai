import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, CheckSquare } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { CurrencyInput } from '../components/CurrencyInput';
import { EMIInputSlider } from '../components/EMIInputSlider';
import { GrowthScenarioCard } from '../components/GrowthScenarioCard';
import { ChartCard } from '../components/ChartCard';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../components/ToastProvider';
import { formatINR } from '../utils/formatters';

export default function GrowthPlannerPage() {
  const { showToast } = useToast();
  const location = useLocation();
  const prefill = location.state?.prefillFromTwin;
  const [form, setForm] = useState(
    prefill || {
      title: 'Add 25 New Monthly Orders',
      currentSalesVolume: 300,
      averageSaleValue: 160,
      operatingCosts: 32000,
      expansionCost: 25000,
      salesChangePercent: 25,
      expenseChangePercent: 12,
      seasonalFluctuationPercent: 10,
    }
  );
  const [growth, setGrowth] = useState(null);
  const [savedList, setSavedList] = useState([]);
  const [saving, setSaving] = useState(false);

  const simulate = async (payload, save = false) => {
    try {
      const { data } = await api.post('/growth/simulate', { ...payload, save });
      setGrowth(data.growth);
      if (save) {
        showToast('Growth scenario saved!');
        const res = await api.get('/growth/scenarios');
        setSavedList(res.data.scenarios || []);
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  useEffect(() => {
    api
      .get('/growth/scenarios')
      .then(({ data }) => setSavedList(data.scenarios || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => simulate(form, false), 220);
    return () => clearTimeout(t);
  }, [form]);

  const handleSave = async () => {
    setSaving(true);
    await simulate(form, true);
    setSaving(false);
  };

  return (
    <AppShell
      title="Business Growth Planner"
      subtitle="Illustrative projections based entirely on your own adjustable assumptions."
      actions={
        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
          <BookmarkPlus className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Growth Scenario'}
        </button>
      }
    >
      <DisclaimerBanner
        className="mb-6"
        message="Illustrative projections only — not AI guarantees or financial forecasts. Test conservative and worst-case assumptions before investing in new stock or equipment."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Growth Assumptions</h2>
            <span className="text-[11px] font-semibold text-slate-500">Quick Scenarios</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              {
                label: 'Sales +25%',
                patch: { title: 'Monthly Sales +25% Expansion', salesChangePercent: 25, expenseChangePercent: 12, expansionCost: 25000 },
              },
              {
                label: 'Expenses +15%',
                patch: { title: 'Operating Costs Rise +15%', salesChangePercent: 5, expenseChangePercent: 15, expansionCost: 0 },
              },
              {
                label: 'New Location / Capital',
                patch: { title: 'Open 2nd Kiosk / Extra Capital', salesChangePercent: 45, expenseChangePercent: 32, expansionCost: 120000 },
              },
              {
                label: 'Demand Dip -20%',
                patch: { title: 'Seasonal Demand Dip (-20%)', salesChangePercent: -20, expenseChangePercent: -5, expansionCost: 0 },
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setForm((p) => ({ ...p, ...preset.patch }))}
                className="rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="gr-title" className="mb-1 block text-xs font-semibold">
              Scenario Name
            </label>
            <input
              id="gr-title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="input-field"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="gr-vol" className="mb-1 block text-xs font-semibold">
                Current Monthly Sales Volume (Units)
              </label>
              <input
                id="gr-vol"
                type="number"
                min={0}
                value={form.currentSalesVolume}
                onChange={(e) =>
                  setForm((p) => ({ ...p, currentSalesVolume: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="input-field"
              />
            </div>

            <CurrencyInput
              id="gr-avg"
              label="Average Sale Value"
              value={form.averageSaleValue}
              onChange={(v) => setForm((p) => ({ ...p, averageSaleValue: Math.max(0, Number(v) || 0) }))}
            />

            <CurrencyInput
              id="gr-op"
              label="Current Monthly Operating Costs"
              value={form.operatingCosts}
              onChange={(v) => setForm((p) => ({ ...p, operatingCosts: Math.max(0, Number(v) || 0) }))}
            />

            <CurrencyInput
              id="gr-expcost"
              label="Proposed Equipment / Stock Cost"
              value={form.expansionCost}
              onChange={(v) => setForm((p) => ({ ...p, expansionCost: Math.max(0, Number(v) || 0) }))}
            />
          </div>

          <EMIInputSlider
            id="gr-saleschg"
            label="Estimated Sales Change (%)"
            value={form.salesChangePercent}
            onChange={(val) => setForm((p) => ({ ...p, salesChangePercent: val }))}
            min={-30}
            max={150}
            step={5}
            suffix="%"
          />

          <EMIInputSlider
            id="gr-expchg"
            label="Estimated Operating Expense Change (%)"
            value={form.expenseChangePercent}
            onChange={(val) => setForm((p) => ({ ...p, expenseChangePercent: val }))}
            min={-20}
            max={100}
            step={2}
            suffix="%"
          />

          <EMIInputSlider
            id="gr-season"
            label="Seasonal Upside / Downside Band (±%)"
            value={form.seasonalFluctuationPercent}
            onChange={(val) => setForm((p) => ({ ...p, seasonalFluctuationPercent: val }))}
            min={0}
            max={40}
            step={2}
            suffix="%"
          />
        </div>

        <div className="space-y-6 lg:col-span-7">
          {growth && (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <GrowthScenarioCard scenario={growth.scenarios.best} tone="emerald" />
                <GrowthScenarioCard scenario={growth.scenarios.base} tone="violet" />
                <GrowthScenarioCard scenario={growth.scenarios.worst} tone="coral" />
              </div>

              <ChartCard
                title="6-Month Illustrative Surplus Trajectory"
                subtitle="Compares Best, Base, and Worst cases against current monthly surplus"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={growth.timeline}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Legend />
                      <Line type="monotone" dataKey="best" name="Best Case" stroke="#10b981" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="base" name="Base Case" stroke="#7c3aed" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="worst" name="Worst Case" stroke="#f43f5e" strokeWidth={2} />
                      <Line type="monotone" dataKey="current" name="Current Baseline" stroke="#94a3b8" strokeDasharray="4 4" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <div className="card-surface p-5">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-bold">Action Checklist Before Spending</h3>
                </div>
                <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {growth.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {savedList.length > 0 && (
            <div className="card-surface p-5">
              <h3 className="text-sm font-bold">Saved Growth Scenarios</h3>
              <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {savedList.map((item) => (
                  <div key={item._id} className="flex items-center justify-between py-2.5">
                    <span className="font-semibold">{item.title}</span>
                    <span className="text-slate-500">
                      Base Surplus: <strong>{formatINR(item.projectedMonthlySurplusBase)}</strong>{' '}
                      {item.breakEvenMonthsBase !== null
                        ? `• Break-even ~${item.breakEvenMonthsBase}m`
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
