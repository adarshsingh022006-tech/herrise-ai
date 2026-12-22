import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { BUSINESS_CATEGORIES } from '../utils/formatters';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { SUPPORTED_LANGUAGES } from '../i18n';

const onboardingSchema = z.object({
  displayName: z.string().min(2, 'Display name is required'),
  preferredLanguage: z.enum(['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn']),
  businessName: z.string().min(2, 'Business name is required'),
  category: z.string().min(2),
  city: z.string().min(2, 'City or town is required'),
  state: z.string().min(2, 'State is required'),
  operatingPeriodMonths: z.coerce.number().min(0).max(600),
  approxMonthlySales: z.coerce.number().min(0),
  approxMonthlyExpenses: z.coerce.number().min(0),
});

const GOAL_SUGGESTIONS = [
  'Build a 3-month business emergency buffer',
  'Track daily sales & costs consistently',
  'Save for new equipment or stock',
  'Understand loan EMI & cash-flow risk',
];

export default function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [selectedGoals, setSelectedGoals] = useState([
    'Track daily sales & costs consistently',
  ]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      displayName: user?.name || '',
      preferredLanguage: user?.preferredLanguage || 'en',
      businessName: '',
      category: 'tiffin_service',
      city: '',
      state: '',
      operatingPeriodMonths: 12,
      approxMonthlySales: 25000,
      approxMonthlyExpenses: 16000,
    },
  });

  const toggleGoal = (goal) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const onSubmit = async (values) => {
    try {
      await api.put('/business/profile', {
        ...values,
        financialGoals: selectedGoals,
      });
      await refreshUser();
      showToast('Business profile saved! Welcome to your workspace.');
      navigate('/dashboard');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] px-4 py-10 dark:bg-[#0f1018]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
            Step 1 of Your Financial Workspace
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
            Tell us about your small business
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Designed for women founders, micro-businesses, self-employed owners, and community enterprises. Only basic non-sensitive details are needed.
          </p>
        </div>

        <DisclaimerBanner
          className="mb-6"
          message="Privacy check: Never enter Aadhaar, PAN, bank account numbers, IFSC codes, or passwords here."
        />

        <form onSubmit={handleSubmit(onSubmit)} className="card-surface space-y-5 p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ob-name" className="mb-1.5 block text-xs font-semibold">
                Display Name
              </label>
              <input id="ob-name" {...register('displayName')} className="input-field" />
              {errors.displayName && (
                <p className="mt-1 text-xs text-rose-600">{errors.displayName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="ob-lang" className="mb-1.5 block text-xs font-semibold">
                Preferred Language
              </label>
              <select id="ob-lang" {...register('preferredLanguage')} className="input-field">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ob-bname" className="mb-1.5 block text-xs font-semibold">
                Business Name
              </label>
              <input
                id="ob-bname"
                {...register('businessName')}
                placeholder="e.g., Sunita Tailoring Studio"
                className="input-field"
              />
              {errors.businessName && (
                <p className="mt-1 text-xs text-rose-600">{errors.businessName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="ob-cat" className="mb-1.5 block text-xs font-semibold">
                Business Category
              </label>
              <select id="ob-cat" {...register('category')} className="input-field">
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ob-city" className="mb-1.5 block text-xs font-semibold">
                City / Town (No street address needed)
              </label>
              <input id="ob-city" {...register('city')} placeholder="e.g., Pune" className="input-field" />
              {errors.city && <p className="mt-1 text-xs text-rose-600">{errors.city.message}</p>}
            </div>

            <div>
              <label htmlFor="ob-state" className="mb-1.5 block text-xs font-semibold">
                State
              </label>
              <input id="ob-state" {...register('state')} placeholder="e.g., Maharashtra" className="input-field" />
              {errors.state && <p className="mt-1 text-xs text-rose-600">{errors.state.message}</p>}
            </div>

            <div>
              <label htmlFor="ob-months" className="mb-1.5 block text-xs font-semibold">
                Operating Period (Months)
              </label>
              <input
                id="ob-months"
                type="number"
                min={0}
                {...register('operatingPeriodMonths')}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="ob-sales" className="mb-1.5 block text-xs font-semibold">
                Approx. Monthly Sales (₹)
              </label>
              <input
                id="ob-sales"
                type="number"
                min={0}
                {...register('approxMonthlySales')}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="ob-exp" className="mb-1.5 block text-xs font-semibold">
                Approx. Monthly Business Expenses (₹)
              </label>
              <input
                id="ob-exp"
                type="number"
                min={0}
                {...register('approxMonthlyExpenses')}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred Financial Goals
            </p>
            <div className="flex flex-wrap gap-2">
              {GOAL_SUGGESTIONS.map((goal) => {
                const active = selectedGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Editable anytime in Profile & Settings</span>
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary px-6">
              {isSubmitting ? 'Saving...' : 'Complete Setup & Open Dashboard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
