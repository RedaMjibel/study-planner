import type { Task } from "../types/task";
import { addDays, fromDay, relativeDay, toDay } from "./dates";

const at = (day: string, time: string) => {
  const date = fromDay(day);
  const [h, m] = time.split(":").map(Number);
  date.setHours(h, m, 0, 0);
  return date.getTime();
};

/** A task without a time is due at the end of its day. */
const dueAt = (task: Task) => (task.dueDate ? (task.dueTime ? at(task.dueDate, task.dueTime) : at(addDays(task.dueDate, 1), "00:00")) : Infinity);

export const isDone = (task: Task) => task.status === "done";
export const isOverdue = (task: Task, now: number) => !isDone(task) && dueAt(task) <= now;
export const finishedOnTime = (task: Task) => Boolean(task.completedAt) && new Date(task.completedAt as string).getTime() <= dueAt(task);
export const finishedDay = (task: Task) => (task.completedAt ? toDay(new Date(task.completedAt)) : null);

export const dueLabel = (task: Task, today: string) => {
  if (!task.dueDate) return "No due date";
  const day = relativeDay(task.dueDate, today);
  return task.dueTime ? `${day}, ${task.dueTime}` : day;
};

/** The same in a sentence: "Due tomorrow, 23:59". */
export const dueText = (task: Task, today: string, start = "Due") => {
  const label = dueLabel(task, today);
  return `${start} ${/^(Today|Tomorrow|Yesterday)/.test(label) ? label[0].toLowerCase() + label.slice(1) : label}`;
};

export const byDue = (a: Task, b: Task) =>
  (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") || (a.dueTime ?? "99").localeCompare(b.dueTime ?? "99") || a.order - b.order;

export const doneSubtasks = (task: Task) => task.subtasks.filter((s) => s.done).length;

export const groupNames = ["Overdue", "Today", "Next 7 days", "Later", "No due date", "Finished"] as const;
export type GroupName = (typeof groupNames)[number];

export const groupOf = (task: Task, now: number): GroupName => {
  const today = toDay(now);
  // What was finished today stays in sight until tomorrow.
  if (isDone(task)) return finishedDay(task) === today ? "Today" : "Finished";
  if (!task.dueDate) return "No due date";
  if (isOverdue(task, now)) return "Overdue";
  if (task.dueDate === today) return "Today";
  return task.dueDate <= addDays(today, 7) ? "Next 7 days" : "Later";
};

/** When to remind. Without a due time, reminders come at 9:00. */
export const remindAt = (task: Task) => {
  if (!task.dueDate || task.reminder === "none") return null;
  if (task.reminder === "hour-before") return at(task.dueDate, task.dueTime ?? "10:00") - 60 * 60 * 1000;
  if (task.reminder === "day-before") return at(addDays(task.dueDate, -1), task.dueTime ?? "09:00");
  return at(task.dueDate, "09:00");
};
