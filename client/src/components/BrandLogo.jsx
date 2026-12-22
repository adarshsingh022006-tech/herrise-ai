export function BrandLogo({ size = 'md', showTagline = false, showText = true }) {
  const boxSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${boxSize} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vyapaarLogoGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#vyapaarLogoGrad)" />
        <path
          d="M17 20L29.5 46L37 31.5L47 18"
          stroke="#ffffff"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M40 18H48V26"
          stroke="#a7f3d0"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <span className="leading-tight">
          <span className="block text-sm font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-base">
            Vyapaar AI
          </span>
          {showTagline && (
            <span className="block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              हर व्यवसाय की डिजिटल शक्ति।
            </span>
          )}
        </span>
      )}
    </span>
  );
}
