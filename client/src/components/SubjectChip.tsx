import { usePlannerStore } from "../store/plannerStore";

export default function SubjectChip({ id }: { id: string | null }) {
  const subject = usePlannerStore((s) => s.subjects.find((item) => item._id === id));
  if (!subject) return null;
  return (
    <span className="max-w-40 truncate rounded-md px-2.5 py-0.5 text-[13px] font-semibold" style={{ background: `var(--${subject.color})`, color: `var(--${subject.color}-ink)` }}>
      {subject.name}
    </span>
  );
}
