import { AlertTriangle, Info } from 'lucide-react';

export function DisclaimerBanner({
  message,
  variant = 'info',
  className = '',
}) {
  const isWarn = variant === 'warning';
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${
        isWarn
          ? 'border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200'
          : 'border-violet-200 bg-violet-50/80 text-violet-900 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-200'
      } ${className}`}
    >
      {isWarn ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
      )}
      <p className="leading-relaxed">{message}</p>
    </div>
  );
}
