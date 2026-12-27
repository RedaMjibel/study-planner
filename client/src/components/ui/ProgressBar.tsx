/** Decorative: the numbers are always written next to it. */
export default function ProgressBar({ value, of, className = "h-2" }: { value: number; of: number; className?: string }) {
  const percent = of > 0 ? Math.min(100, (100 * value) / of) : 0;
  return (
    <div aria-hidden="true" className={`overflow-hidden rounded-full bg-soft ${className}`}>
      <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${percent}%` }} />
    </div>
  );
}
