import { z } from "zod";
import { SUBJECT_COLORS } from "../models/Subject";
import { day, id, title } from "./common";

const name = z.string("Add a name").trim().min(1, "Add a name").max(60, "Use 60 characters or fewer");

const subjectFields = {
  name,
  color: z.enum(SUBJECT_COLORS),
  weeklyGoalMinutes: z.number("Use a number of hours").int().min(0, "Use 0 or more").max(6000, "Use 100 hours or fewer"),
};
export const createSubjectSchema = z.object(subjectFields).partial().extend({ name });
export const updateSubjectSchema = z.object(subjectFields).partial();

const projectFields = { name, category: z.string().trim().max(60, "Use 60 characters or fewer") };
export const createProjectSchema = z.object(projectFields).partial().extend({ name });
export const updateProjectSchema = z.object(projectFields).partial();

export const blockSchema = z
  .object({
    title,
    day,
    start: z.number().int().min(0).max(1425),
    minutes: z.number().int().min(15, "Plan at least 15 minutes").max(1440),
    task: id.nullable().default(null),
    subject: id.nullable().default(null),
  })
  .refine((b) => b.start + b.minutes <= 1440, { path: ["minutes"], message: "This runs past midnight" });

export const sessionSchema = z.object({
  // Made by the browser, so saving the same session twice keeps only one.
  key: z.string().min(1).max(100),
  title: z.string().trim().max(200).default(""),
  day,
  startedAt: z.iso.datetime({ offset: true }),
  minutes: z.number("Use a number of minutes").int().min(1, "Use at least 1 minute").max(1440, "Use 1,440 minutes or fewer"),
  task: id.nullable().default(null),
  subject: id.nullable().default(null),
});

const link = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Use a link that starts with http:// or https://");

const noteFields = {
  title,
  body: z.string().max(50000, "This note is too long"),
  subject: id.nullable(),
  resources: z.array(z.object({ title, url: link })).max(50, "Use 50 resources or fewer"),
};
export const createNoteSchema = z.object(noteFields).partial().extend({ title });
export const updateNoteSchema = z.object(noteFields).partial();
