type Props<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** A row of choices where one is always on. */
export default function Segments<T extends string>({ label, options, value, onChange, className = "bg-card" }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={`flex w-fit flex-wrap gap-1 rounded-xl p-1 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 rounded-[9px] px-3 font-semibold sm:px-4 ${option.value === value ? "bg-soft text-soft-ink" : "text-muted hover:text-ink"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
