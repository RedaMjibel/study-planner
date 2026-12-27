import { z } from "zod";

const fields = {
  title: z.string("Give the task a title").trim().min(1, "Give the task a title").max(200, "Use 200 characters or fewer"),
  description: z.string().max(5000, "Use 5,000 characters or fewer"),
  status: z.enum(["todo", "in-progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
  dueDate: z.union([z.iso.date(), z.iso.datetime({ offset: true })]).nullable(),
};

// Unknown keys, such as owner, are dropped.
export const updateTaskSchema = z.object(fields).partial();
export const createTaskSchema = updateTaskSchema.extend({ title: fields.title });
