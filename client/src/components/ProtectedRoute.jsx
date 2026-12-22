import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { LoadingSkeleton } from './LoadingSkeleton';

export function ProtectedRoute({ children, allowIncompleteOnboarding = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-[#0f1522]">
          <BrandLogo showTagline />
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            Loading workspace...
          </span>
        </div>
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (
    !allowIncompleteOnboarding &&
    user.role === 'entrepreneur' &&
    !user.onboardingCompleted &&
    location.pathname !== '/onboarding'
  ) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
