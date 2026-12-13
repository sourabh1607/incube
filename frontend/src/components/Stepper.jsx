import { Icon } from "./icons.jsx";

// Quantity stepper: minus / count / plus, clamped to [1, max].
export default function Stepper({ value, onChange, max, disabled = false }) {
  const clamp = (n) => Math.max(1, Math.min(max || 1, n));
  const button =
    "flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 " +
    "ring-1 ring-slate-200 dark:ring-slate-700 transition hover:bg-slate-50 dark:hover:bg-slate-800 hover:ring-slate-300 " +
    "active:scale-95 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="One fewer ticket"
        className={button}
        disabled={disabled || value <= 1}
        onClick={() => onChange(clamp(value - 1))}
      >
        <Icon name="minus" className="h-4 w-4" strokeWidth={2.2} />
      </button>
      <span className="w-10 text-center text-base font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="One more ticket"
        className={button}
        disabled={disabled || value >= max}
        onClick={() => onChange(clamp(value + 1))}
      >
        <Icon name="plus" className="h-4 w-4" strokeWidth={2.2} />
      </button>
    </div>
  );
}
