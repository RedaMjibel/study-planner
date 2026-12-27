import type { Priority } from "../types/task";

const labels = { low: "Low", medium: "Medium", high: "High" };

export default function PriorityChip({ priority }: { priority: Priority }) {
  return (
    <span className={`rounded-md px-2.5 py-0.5 text-[13px] font-semibold ${priority === "high" ? "bg-danger text-danger-ink" : "bg-page text-muted"}`}>
      {labels[priority]}
    </span>
  );
}
