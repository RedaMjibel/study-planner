import type { Exam } from "../types/planner";
import type { Task } from "../types/task";
import { addDays, fromDay, toDay } from "./dates";
import { dueText, isDone, isOverdue, remindAt } from "./tasks";

export type ReminderItem = { id: string; title: string; text: string; day: string; at: number; late: boolean; task?: Task };

/** What the bell shows: reminders whose time has come, overdue tasks, and exams from the morning before. */
export const currentReminders = (tasks: Task[], exams: Exam[], now: number): ReminderItem[] => {
  const today = toDay(now);
  const forTasks = tasks
    .filter((task) => !isDone(task) && task.dueDate)
    .flatMap((task): ReminderItem[] => {
      const due = `${task.dueDate}T${task.dueTime ?? ""}`;
      const item = { title: task.title, day: task.dueDate as string, task };
      if (isOverdue(task, now)) return [{ ...item, id: `${task._id}:overdue:${due}`, text: dueText(task, today, "Was due"), at: 0, late: true }];
      const at = remindAt(task);
      return at !== null && at <= now ? [{ ...item, id: `${task._id}:reminder:${due}`, text: dueText(task, today), at, late: false }] : [];
    });
  const forExams = exams
    .filter((exam) => exam.day === today || (exam.day === addDays(today, 1) && new Date(now).getHours() >= 9))
    .map((exam): ReminderItem => {
      const word = exam.day === today ? "today" : "tomorrow";
      return { id: `${exam._id}:exam-${word}:${exam.day}`, title: exam.title, text: [`Exam ${word}`, exam.time, exam.place].filter(Boolean).join(", "), day: exam.day, at: fromDay(exam.day).getTime(), late: false };
    });
  return [...forExams, ...forTasks].sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at);
};
