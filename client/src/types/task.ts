export type Priority = "low" | "medium" | "high";
export type Status = "todo" | "in-progress" | "done";
export type Repeat = "none" | "daily" | "weekly" | "monthly";
export type Reminder = "none" | "on-day" | "hour-before" | "day-before";

export type Subtask = { _id?: string; title: string; done: boolean };

export type Task = {
  _id: string;
  title: string;
  description?: string;
  status: Status;
  priority: Priority;
  tags: string[];
  subject: string | null;
  project: string | null;
  subtasks: Subtask[];
  dueDate: string | null;
  dueTime: string | null;
  repeat: Repeat;
  reminder: Reminder;
  order: number;
  completedAt: string | null;
  createdAt: string;
};

export type TaskInput = Partial<Omit<Task, "_id" | "createdAt" | "completedAt">>;
