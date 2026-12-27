export type Priority = "low" | "medium" | "high";
export type Status = "todo" | "in-progress" | "done";

export type Task = {
  _id: string;
  title: string;
  description?: string;
  status: Status;
  priority: Priority;
  tags: string[];
  dueDate?: string | null;
  createdAt: string;
};

export type TaskInput = Partial<Omit<Task, "_id" | "createdAt">>;
