import { z } from "zod";
import { TOPIC_LEVELS } from "../models/Exam";
import { SUBJECT_COLORS } from "../models/Subject";
import { TRASH_KINDS } from "../models/Trash";
import { id } from "../validation/common";

// What the API answers with. tests/docs.test.ts compares these with real answers.

const day = z.iso.date().meta({ examples: ["2027-01-14"] });
const link = id.nullable();
const moment = z.iso.datetime().meta({ examples: ["2027-01-14T10:00:00.000Z"] });

export const User = z.object({
  id,
  name: z.string(),
  email: z.email(),
  theme: z.enum(["system", "light", "dark"]),
  focusMinutes: z.number(),
  shortBreakMinutes: z.number(),
  longBreakMinutes: z.number(),
  showTour: z.boolean(),
});

export const Task = z.object({
  _id: id,
  title: z.string(),
  description: z.string().optional(),
  status: z.enum(["todo", "in-progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  tags: z.array(z.string()),
  subject: link,
  project: link,
  subtasks: z.array(z.object({ _id: id, title: z.string(), done: z.boolean() })),
  dueDate: day.nullable(),
  dueTime: z.string().nullable(),
  reminder: z.enum(["none", "on-day", "hour-before", "day-before"]),
  repeat: z.enum(["none", "daily", "weekly", "monthly"]),
  order: z.number().describe("Position on the board. Smaller comes first."),
  completedAt: moment.nullable(),
  createdAt: moment,
});
export const TaskChange = z.object({
  task: Task,
  added: Task.optional().describe("The next task, when a repeating one was finished"),
  removed: id.optional().describe("The next task that was taken away, when a repeating one was reopened"),
});

export const Subject = z.object({ _id: id, name: z.string(), color: z.enum(SUBJECT_COLORS), weeklyGoalMinutes: z.number() });
export const Project = z.object({ _id: id, name: z.string(), category: z.string() });
export const CalendarEntry = z.object({
  _id: id,
  title: z.string(),
  day,
  start: z.number().describe("Minutes after midnight"),
  minutes: z.number(),
  task: link,
  subject: link,
});
export const Class = z.object({
  _id: id,
  title: z.string(),
  subject: link,
  place: z.string(),
  teacher: z.string(),
  weekdays: z.array(z.number()).describe("1 is Monday and 7 is Sunday"),
  start: z.number().describe("Minutes after midnight"),
  minutes: z.number(),
  everyWeeks: z.union([z.literal(1), z.literal(2)]),
  from: day,
  until: day.nullable(),
  skipped: z.array(day),
});
export const Exam = z.object({
  _id: id,
  title: z.string(),
  subject: link,
  day,
  time: z.string().nullable(),
  place: z.string(),
  topics: z.array(z.object({ _id: id, title: z.string(), level: z.enum(TOPIC_LEVELS) })),
});
export const Note = z.object({
  _id: id,
  title: z.string(),
  body: z.string(),
  subject: link,
  resources: z.array(z.object({ _id: id, title: z.string(), url: z.string() })),
  createdAt: moment,
  updatedAt: moment,
});
export const StudySession = z.object({
  _id: id,
  key: z.string(),
  title: z.string(),
  day,
  startedAt: moment,
  minutes: z.number(),
  task: link,
  subject: link,
});
export const DayTotal = z.object({ day, subject: link, minutes: z.number() });

export const Deleted = z.object({ undo: id.describe(`Send this to /trash/{id}/restore within a day to undo it. Works for: ${TRASH_KINDS.join(", ")}.`) });
export const Backup = z.object({
  exportedAt: moment,
  profile: User,
  subjects: z.array(Subject),
  projects: z.array(Project),
  tasks: z.array(Task),
  notes: z.array(Note),
  calendar: z.array(CalendarEntry),
  classes: z.array(Class),
  exams: z.array(Exam),
  studySessions: z.array(StudySession.omit({ key: true })),
});
export const Health = z.object({ status: z.enum(["ok", "unavailable"]), database: z.enum(["connected", "disconnected"]) });
export const Problem = z.object({
  message: z.string().describe("What went wrong, in words that can be shown to the user"),
  fields: z.record(z.string(), z.string()).optional().describe("A message for each field that needs fixing"),
  requestId: z.string().optional().describe("Only for errors in the server. The same number is in its log."),
});
