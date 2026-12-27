import { subjectColors, type Subject } from "../types/planner";

/** The first color no subject uses yet. */
export const nextColor = (subjects: Subject[]) =>
  subjectColors.find((color) => !subjects.some((s) => s.color === color)) ?? subjectColors[subjects.length % subjectColors.length];

export const colorStyle = (subject?: Subject) => {
  const color = subject?.color ?? "gray";
  return { background: `var(--${color})`, color: `var(--${color}-ink)` };
};
