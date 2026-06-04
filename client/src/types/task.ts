
export type Priority = "low" | "medium" | "high";
export type Task = {
  _id: string;
  title: string;
  description?: string;

  status: "todo" | "in-progress" | "done";
    priority: Priority;
  tags: string[];

  dueDate?: string;

  createdAt: string;
};