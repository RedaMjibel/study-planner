import { z } from "zod";
import { day, id, time, title, uniqueIds } from "./common";

const fields = {
  title,
  description: z.string().max(5000, "Use 5,000 characters or fewer"),
  status: z.enum(["todo", "in-progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  tags: z
    .array(z.string().trim().min(1).max(40, "Keep each tag under 40 characters"))
    .max(20, "Use 20 tags or fewer")
    .transform((tags) => [...new Set(tags)]),
  subject: id.nullable(),
  project: id.nullable(),
  subtasks: z
    .array(z.object({ _id: id.optional(), title, done: z.boolean().default(false) }))
    .max(100, "Use 100 subtasks or fewer")
    .refine(uniqueIds, "The same subtask is listed twice"),
  dueDate: day.nullable(),
  dueTime: time.nullable(),
  repeat: z.enum(["none", "daily", "weekly", "monthly"]),
  reminder: z.enum(["none", "on-day", "hour-before", "day-before"]),
  order: z.number(),
};

// Unknown keys, such as owner, are dropped.
export const createTaskSchema = z.object(fields).partial().extend({ title: fields.title });
export const updateTaskSchema = z
  .object(fields)
  .partial()
  // The user's own date, so a finished repeating task moves to the right day.
  .extend({ today: day.optional() });
