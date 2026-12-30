import type { Exam, TopicLevel } from "../types/planner";
import { fromDay, shortDate } from "./dates";

export const levels: { value: TopicLevel; label: string }[] = [
  { value: "to-learn", label: "To learn" },
  { value: "learning", label: "Learning" },
  { value: "known", label: "Known" },
];

export const byDay = (a: Exam, b: Exam) => a.day.localeCompare(b.day) || (a.time ?? "99").localeCompare(b.time ?? "99");

export const daysUntil = (day: string, today: string) => Math.round((fromDay(day).getTime() - fromDay(today).getTime()) / (24 * 60 * 60 * 1000));

export const countdown = (exam: Exam, today: string) => {
  const days = daysUntil(exam.day, today);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : days > 1 ? `In ${days} days` : "Finished";
};

export const examWhen = (exam: Exam) => [shortDate(exam.day), exam.time, exam.place].filter(Boolean).join(", ");

export const knownTopics = (exam: Exam) => exam.topics.filter((t) => t.level === "known").length;

/** Out of 100. A chapter being learned counts for half. */
export const readiness = (exam: Exam) => {
  if (exam.topics.length === 0) return 0;
  const points = exam.topics.reduce((sum, t) => sum + (t.level === "known" ? 2 : t.level === "learning" ? 1 : 0), 0);
  return Math.round((50 * points) / exam.topics.length);
};

/** The first chapter that isn't known yet. */
export const nextTopic = (exam: Exam) => exam.topics.find((t) => t.level !== "known");
