import type { ReactNode } from "react";

type Props = { title?: string; aside?: ReactNode; className?: string; children: ReactNode };

export default function Card({ title, aside, className = "", children }: Props) {
  return (
    <section className={`rounded-[14px] bg-card p-5 ${className}`}>
      {title && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {aside && <div className="text-sm text-muted">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
