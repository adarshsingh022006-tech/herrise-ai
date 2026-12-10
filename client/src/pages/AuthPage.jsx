import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { getErrorMessage } from '../api/client';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { SUPPORTED_LANGUAGES } from '../i18n';

const LANG_CODES = ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn'];

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Enter at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  preferredLanguage: z.enum(LANG_CODES).default('en'),
});

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { t, i18n } = useTranslation();
  const { login, register: registerUser, demoLogin, storageMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      preferredLanguage: LANG_CODES.includes(i18n.language) ? i18n.language : 'en',
    },
  });

  const redirectAfterAuth = (user) => {
    if (user.role === 'admin') {
      navigate('/admin');
    } else if (user.role === 'mentor') {
      navigate('/mentor-dashboard');
    } else if (!user.onboardingCompleted) {
      navigate('/onboarding');
    } else {
      navigate('/dashboard');
    }
  };

  const onSubmit = async (values) => {
    try {
      const user = isRegister ? await registerUser(values) : await login(values);
      showToast(isRegister ? 'Account created! Let us set up your profile.' : 'Welcome back!');
      redirectAfterAuth(user);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDemoRole = async (role) => {
    setDemoLoadingRole(role);
    try {
      const user = await demoLogin(role);
      showToast(`Signed in to fictional ${role} demo account.`);
      redirectAfterAuth(user);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDemoLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] px-4 py-8 dark:bg-[#0f1018]">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-sm font-extrabold">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-emerald-500 text-xs font-extrabold text-white">
            HR
          </span>
          {t('brand.name')}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle />
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-8 lg:grid-cols-12">
        <div className="card-surface p-6 sm:p-8 lg:col-span-7">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {isRegister ? 'Create Your HerRise AI Account' : 'Sign In to HerRise AI'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isRegister
              ? 'Start tracking business cash flow and financial plans in minutes.'
              : 'Access your business records, Financial Passport, and planning simulators.'}
          </p>

          {storageMode === 'non-persistent-preview' && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>Demo Preview Mode (No Cloud DB Connected):</strong> Newly registered accounts live in temporary server memory for your active session; for always-ready demo exploration, use{' '}
              <strong>Instant Fictional Demo Access</strong> on the right.
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold">
                  {t('forms.fullName')}
                </label>
                <input
                  id="auth-name"
                  {...register('name')}
                  placeholder="e.g., Sunita Jadhav"
                  className="input-field"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold">
                {t('forms.email')}
              </label>
              <input
                id="auth-email"
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="input-field"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold">
                {t('forms.password')}
              </label>
              <input
                id="auth-password"
                type="password"
                {...register('password')}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                className="input-field"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            {isRegister && (
              <div>
                <label htmlFor="auth-lang" className="mb-1.5 block text-xs font-semibold">
                  Preferred Language
                </label>
                <select id="auth-lang" {...register('preferredLanguage')} className="input-field">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native} ({l.label})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
              {isSubmitting
                ? 'Please wait...'
                : isRegister
                ? 'Create Account'
                : 'Log In'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            {isRegister ? 'Already have an account?' : 'New to HerRise AI?'}{' '}
            <Link
              to={isRegister ? '/login' : '/register'}
              className="font-bold text-violet-600 hover:underline"
            >
              {isRegister ? 'Sign in here' : 'Create a free account'}
            </Link>
          </p>
        </div>

        {/* Demo Quick Access Panel */}
        <div className="space-y-4 lg:col-span-5">
          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-600">
              <Sparkles className="h-4 w-4" />
              Instant Fictional Demo Access
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Explore the complete platform immediately with pre-populated fictional accounts (no personal data needed).
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => handleDemoRole('entrepreneur')}
                disabled={Boolean(demoLoadingRole)}
                className="btn-primary w-full justify-between"
              >
                <span>Entrepreneur: Asha Patil</span>
                <span className="text-[11px] opacity-85">
                  {demoLoadingRole === 'entrepreneur' ? 'Loading...' : 'Demo →'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleDemoRole('mentor')}
                disabled={Boolean(demoLoadingRole)}
                className="btn-secondary w-full justify-between"
              >
                <span>Demo Mentor: Meera Deshmukh</span>
                <span className="text-[11px]">
                  {demoLoadingRole === 'mentor' ? 'Loading...' : 'Portal →'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleDemoRole('admin')}
                disabled={Boolean(demoLoadingRole)}
                className="btn-secondary w-full justify-between"
              >
                <span>Demo Admin Coordinator</span>
                <span className="text-[11px]">
                  {demoLoadingRole === 'admin' ? 'Loading...' : 'Console →'}
                </span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p>
                We never collect Aadhaar, PAN, bank passwords, or real credit bureau reports. Sessions use secure httpOnly cookies.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
