export function EMIInputSlider({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  prefix = '',
  suffix = '',
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-900">
          {prefix && <span className="text-xs font-semibold text-slate-500">{prefix}</span>}
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const raw = Number(e.target.value);
              if (Number.isNaN(raw)) return;
              onChange(Math.max(min, Math.min(max, raw)));
            }}
            className="w-24 bg-transparent text-right text-sm font-bold text-violet-700 focus:outline-none dark:text-violet-300"
          />
          {suffix && <span className="text-xs font-semibold text-slate-500">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, Number(value) || min))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-violet-100 accent-violet-600 dark:bg-slate-800"
      />
      <div className="flex justify-between text-[11px] text-slate-400">
        <span>
          {prefix}
          {Number(min).toLocaleString('en-IN')}
          {suffix}
        </span>
        <span>
          {prefix}
          {Number(max).toLocaleString('en-IN')}
          {suffix}
        </span>
      </div>
    </div>
  );
}
