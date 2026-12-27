type Bar = { label: string; value: number; text: string; current?: boolean };

export default function BarChart({ bars, summary, height = 150 }: { bars: Bar[]; summary: string; height?: number }) {
  const max = Math.max(...bars.map((b) => b.value), 0);

  return (
    <div role="img" aria-label={summary} className="grid items-end gap-2" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
      {bars.map((bar) => (
        <div key={bar.label} className="flex flex-col items-center gap-1.5 text-[13px] text-muted">
          <span className="h-5 whitespace-nowrap font-semibold text-ink">{bar.value > 0 && bar.text}</span>
          <div className="flex w-full max-w-[34px] items-end" style={{ height }}>
            <div
              className={`w-full rounded-b-sm rounded-t-md ${bar.value === 0 ? "bg-line" : bar.current ? "bg-accent" : "bg-bar"}`}
              style={{ height: bar.value === 0 ? 4 : Math.max(8, (bar.value / max) * height) }}
            />
          </div>
          <span className="whitespace-nowrap max-sm:text-[11px]">{bar.label}</span>
        </div>
      ))}
    </div>
  );
}
