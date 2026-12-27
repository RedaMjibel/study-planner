import type { Task } from "../types/task";
import { dueText, isDone, isOverdue, remindAt } from "./tasks";
import { toDay } from "./dates";

export type ReminderItem = { id: string; task: Task; text: string; at: number };

/** What the bell shows: reminders whose time has come, and overdue tasks. */
export const currentReminders = (tasks: Task[], now: number): ReminderItem[] => {
  const today = toDay(now);
  return tasks
    .filter((task) => !isDone(task) && task.dueDate)
    .flatMap((task): ReminderItem[] => {
      const due = `${task.dueDate}T${task.dueTime ?? ""}`;
      if (isOverdue(task, now)) return [{ id: `${task._id}:overdue:${due}`, task, text: dueText(task, today, "Was due"), at: 0 }];
      const at = remindAt(task);
      return at !== null && at <= now ? [{ id: `${task._id}:reminder:${due}`, task, text: dueText(task, today), at }] : [];
    })
    .sort((a, b) => (a.task.dueDate ?? "").localeCompare(b.task.dueDate ?? "") || a.at - b.at);
};
