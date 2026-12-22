import { useEffect, useState } from 'react';
import { PiggyBank, Plus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { AppShell } from '../components/AppShell';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { BUSINESS_CATEGORIES, formatINR } from '../utils/formatters';

export default function SettingsPage() {
  const { user, setUser, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({
    displayName: user?.name || '',
    businessName: '',
    category: 'tiffin_service',
    city: '',
    state: '',
    operatingPeriodMonths: 12,
    approxMonthlySales: 0,
    approxMonthlyExpenses: 0,
  });
  const [goals, setGoals] = useState([]);
  const [newGoal, setNewGoal] = useState({ title: '', targetAmount: 20000, currentSaved: 0 });
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackCat, setFeedbackCat] = useState('usability');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/business/profile');
      if (data.profile) setProfile(data.profile);
      setGoals(data.savingsGoals || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/business/profile', {
        displayName: profile.displayName,
        businessName: profile.businessName,
        category: profile.category,
        city: profile.city,
        state: profile.state,
        operatingPeriodMonths: Number(profile.operatingPeriodMonths) || 0,
        approxMonthlySales: Number(profile.approxMonthlySales) || 0,
        approxMonthlyExpenses: Number(profile.approxMonthlyExpenses) || 0,
      });
      await refreshUser();
      showToast('Business profile updated.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAddGoal = async (e) => {
    e.preventDefault();
    try {
      await api.post('/business/savings-goals', newGoal);
      setNewGoal({ title: '', targetAmount: 20000, currentSaved: 0 });
      showToast('Savings goal added.');
      await loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleIncrementSaved = async (goal, delta) => {
    try {
      await api.patch(`/business/savings-goals/${goal._id}`, {
        currentSaved: Math.max(0, (goal.currentSaved || 0) + delta),
      });
      await loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
      await api.delete(`/business/savings-goals/${id}`);
      showToast('Savings goal deleted.', 'info');
      await loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleConsentChange = async (checked) => {
    try {
      await api.patch('/assistant/consent', { aiExternalConsent: checked });
      setUser((prev) => (prev ? { ...prev, aiExternalConsent: checked } : prev));
      showToast('AI consent preference updated.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/feedback', {
        category: feedbackCat,
        rating: 5,
        message: feedbackMsg,
      });
      setFeedbackMsg('');
      showToast('Thank you! Your non-sensitive feedback has been recorded.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteRecords = async () => {
    try {
      await api.delete('/auth/demo-records');
      setConfirmDeleteOpen(false);
      showToast('All your transactions, simulations, passports, chats, and bookings were deleted.', 'info');
      await loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your business profile, savings goals, AI consent, and data controls."
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Business Profile */}
          <form onSubmit={handleSaveProfile} className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-7">
            <h2 className="text-base font-bold">Business Profile</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Display Name</label>
                <input
                  value={profile.displayName}
                  onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value }))}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Business Name</label>
                <input
                  value={profile.businessName}
                  onChange={(e) => setProfile((p) => ({ ...p, businessName: e.target.value }))}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Category</label>
                <select
                  value={profile.category}
                  onChange={(e) => setProfile((p) => ({ ...p, category: e.target.value }))}
                  className="input-field"
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Operating Months</label>
                <input
                  type="number"
                  min={0}
                  value={profile.operatingPeriodMonths}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, operatingPeriodMonths: e.target.value }))
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">City</label>
                <input
                  value={profile.city}
                  onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">State</label>
                <input
                  value={profile.state}
                  onChange={(e) => setProfile((p) => ({ ...p, state: e.target.value }))}
                  required
                  className="input-field"
                />
              </div>
            </div>
            <button type="submit" className="btn-primary">
              Save Business Profile
            </button>
          </form>

          {/* Savings Goals */}
          <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <PiggyBank className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold">Savings Goals</h2>
            </div>

            <div className="space-y-3">
              {goals.map((g) => {
                const pct = Math.min(100, Math.round(((g.currentSaved || 0) / g.targetAmount) * 100));
                return (
                  <div key={g._id} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/60">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold">{g.title}</p>
                        <p className="text-slate-500">
                          {formatINR(g.currentSaved)} of {formatINR(g.targetAmount)} ({pct}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(g._id)}
                        aria-label="Delete savings goal"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleIncrementSaved(g, 500)}
                        className="rounded-lg bg-white px-2 py-1 font-semibold text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-300"
                      >
                        +₹500
                      </button>
                      <button
                        type="button"
                        onClick={() => handleIncrementSaved(g, 2000)}
                        className="rounded-lg bg-white px-2 py-1 font-semibold text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-300"
                      >
                        +₹2,000
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddGoal} className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <input
                value={newGoal.title}
                onChange={(e) => setNewGoal((p) => ({ ...p, title: e.target.value }))}
                placeholder="New goal title (e.g., Sewing Machine)"
                required
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  value={newGoal.targetAmount}
                  onChange={(e) => setNewGoal((p) => ({ ...p, targetAmount: e.target.value }))}
                  placeholder="Target ₹"
                  required
                  className="input-field"
                />
                <input
                  type="number"
                  min={0}
                  value={newGoal.currentSaved}
                  onChange={(e) => setNewGoal((p) => ({ ...p, currentSaved: e.target.value }))}
                  placeholder="Saved so far ₹"
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-secondary w-full text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add Savings Goal
              </button>
            </form>
          </div>

          {/* Privacy, Consent & Feedback */}
          <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-6">
            <h2 className="text-base font-bold">AI Privacy & Data Controls</h2>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800">
              <input
                type="checkbox"
                checked={Boolean(user?.aiExternalConsent)}
                onChange={(e) => handleConsentChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-violet-600"
              />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Allow optional server-side external AI processing
                </p>
                <p className="mt-0.5 text-slate-500">
                  When disabled, AI Financial Assistant runs 100% locally in Demo Guidance mode without sending business context externally.
                </p>
              </div>
            </label>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/40">
              <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                Delete Your Demo / Recorded Data
              </p>
              <p className="mt-1 text-xs text-rose-800/80 dark:text-rose-300/80">
                Deletes your transactions, savings goals, generated passports, saved scenarios, AI chats, and consultation bookings.
              </p>
              {!confirmDeleteOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="mt-3 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Delete My Recorded Data
                </button>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteRecords}
                    className="rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-bold text-white"
                  >
                    Yes, Permanently Delete My Records
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleFeedbackSubmit} className="card-surface space-y-3 p-5 sm:p-6 lg:col-span-6">
            <h2 className="text-base font-bold">Share Non-Sensitive App Feedback</h2>
            <p className="text-xs text-slate-500">
              Tell our demo admins how translations, calculators, or labels can be improved (do not include personal financial details).
            </p>
            <select
              value={feedbackCat}
              onChange={(e) => setFeedbackCat(e.target.value)}
              className="input-field"
            >
              <option value="usability">Usability & Layout</option>
              <option value="translation">Language Translations (EN/HI/MR)</option>
              <option value="feature_idea">Feature Idea</option>
              <option value="bug_report">Bug Report</option>
            </select>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={500}
              value={feedbackMsg}
              onChange={(e) => setFeedbackMsg(e.target.value)}
              placeholder="Write your feedback..."
              className="input-field"
            />
            <button type="submit" className="btn-primary">
              Submit Feedback
            </button>
          </form>

          <div className="card-surface space-y-4 p-5 sm:p-6 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Platform Plan & Partnership Architecture (Prototype Preview)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Planned product tiers designed for solo micro-businesses, Samuh collectives, and NGO/SHG literacy programs. No paid checkout or active billing is enabled in this prototype.
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                Active Mode: Free Hackathon Demo
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  tier: 'Starter (Freemium)',
                  audience: 'Individual micro-entrepreneurs',
                  details: 'Bookkeeping ledger, EMI math simulator, Fraud Shield, Scheme Navigator, and Financial Passport summary.',
                },
                {
                  tier: 'Growth Pro (Planned)',
                  audience: 'Scaling small businesses',
                  details: 'Unlimited Financial Decision Twin scenarios, deep AI Document Decoder Q&A, and exportable multi-month PDF packs.',
                },
                {
                  tier: 'Samuh Collective (Planned)',
                  audience: 'Self-help & community groups',
                  details: 'Shared member contribution ledger, transparent loan & repayment logs, and group coordinator summaries.',
                },
                {
                  tier: 'Institutional & NGO',
                  audience: 'Entrepreneurship & literacy cohorts',
                  details: 'Multi-language cohort onboarding, training curriculum workflows, and non-sensitive aggregate program insights.',
                },
              ].map((plan) => (
                <div
                  key={plan.tier}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{plan.tier}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {plan.audience}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {plan.details}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
