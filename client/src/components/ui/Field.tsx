import { useId, type ReactNode } from "react";

type ControlProps = { id: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string };

type Props = {
  label: string;
  error?: string;
  hint?: string;
  children: (control: ControlProps) => ReactNode;
};

/** A label, its control and the message under it, connected for screen readers. */
export default function Field({ label, error, hint, children }: Props) {
  const id = useId();
  const note = error || hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({
        id,
        className: `min-h-11 w-full rounded-[10px] border bg-card px-3 py-2.5 ${error ? "border-danger-ink" : "border-control"}`,
        "aria-invalid": Boolean(error),
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={`text-sm ${error ? "text-danger-ink" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
