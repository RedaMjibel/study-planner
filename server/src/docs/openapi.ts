import { z } from "zod";
import { changePasswordSchema, loginSchema, registerSchema, updateProfileSchema } from "../validation/auth";
import * as planner from "../validation/planner";
import { createTaskSchema, updateTaskSchema } from "../validation/task";
import { SESSION_COOKIE } from "../utils/session";
import * as answers from "./answers";

// The descriptions come from the same rules that check each request, so they can't drift apart.

type Schema = z.ZodType;
type Method = "get" | "post" | "put" | "patch" | "delete";
type Endpoint = {
  method: Method;
  path: string;
  tag: string;
  summary: string;
  description?: string;
  body?: string;
  query?: "range";
  /** The status and the answer, or null when there is nothing to answer with. */
  answer: [number, string | null, "list"?];
  problems?: number[];
  open?: boolean;
};

/** What each request looks like, and an example that the docs page fills in. */
export const bodies: Record<string, { schema: Schema; example: object }> = {
  Register: { schema: registerSchema, example: { name: "Amina", email: "amina@example.com", password: "at-least-8-characters-1" } },
  Login: { schema: loginSchema, example: { email: "amina@example.com", password: "at-least-8-characters" } },
  ProfileChanges: { schema: updateProfileSchema, example: { theme: "dark", focusMinutes: 50 } },
  PasswordChange: { schema: changePasswordSchema, example: { currentPassword: "at-least-8-characters", newPassword: "another-long-password-2" } },
  NewTask: {
    schema: createTaskSchema,
    example: { title: "Biology essay", priority: "high", tags: ["writing"], subtasks: [{ title: "Outline" }], dueDate: "2027-01-14", dueTime: "18:00", reminder: "day-before" },
  },
  TaskChanges: { schema: updateTaskSchema, example: { status: "done", today: "2027-01-14" } },
  NewSubject: { schema: planner.createSubjectSchema, example: { name: "Biology", color: "green", weeklyGoalMinutes: 180 } },
  SubjectChanges: { schema: planner.updateSubjectSchema, example: { weeklyGoalMinutes: 240 } },
  NewProject: { schema: planner.createProjectSchema, example: { name: "Finals", category: "Exams" } },
  ProjectChanges: { schema: planner.updateProjectSchema, example: { category: "Coursework" } },
  CalendarEntryDetails: { schema: planner.blockSchema, example: { title: "Study cells", day: "2027-01-14", start: 540, minutes: 60 } },
  ClassDetails: { schema: planner.lessonSchema, example: { title: "Biology lecture", place: "Hall B", weekdays: [1, 3], start: 600, minutes: 90, from: "2027-01-04", until: "2027-06-30" } },
  NewExam: { schema: planner.createExamSchema, example: { title: "Biology final", day: "2027-01-20", time: "09:00", place: "Hall B", topics: [{ title: "Cells" }, { title: "Genetics" }] } },
  ExamChanges: { schema: planner.updateExamSchema, example: { topics: [{ title: "Cells", level: "known" }, { title: "Genetics", level: "learning" }] } },
  NewNote: { schema: planner.createNoteSchema, example: { title: "Osmosis", body: "Water moves towards more salt.", resources: [{ title: "Video", url: "https://example.com" }] } },
  NoteChanges: { schema: planner.updateNoteSchema, example: { body: "Water moves through a membrane." } },
  NewStudySession: { schema: planner.sessionSchema, example: { key: "any-text-once", title: "Read chapter 4", day: "2027-01-14", startedAt: "2027-01-14T10:00:00Z", minutes: 25 } },
};

type Collection = { path: string; tag: string; one: string; answer: string; create: string; change: string; unique?: boolean; links?: boolean };

/** Listing, adding, changing and deleting work the same way everywhere. */
const collection = ({ path, tag, one, answer, create, change, unique = false, links = true }: Collection): Endpoint[] => [
  { method: "get", path, tag, summary: `List your ${tag.toLowerCase()}`, answer: [200, answer, "list"] },
  {
    method: "post",
    path,
    tag,
    summary: `Add ${one}`,
    description: links ? "A subject, project or task it points to must be yours." : undefined,
    body: create,
    answer: [201, answer],
    problems: unique ? [400, 409] : [400],
  },
  { method: "put", path: `${path}/{id}`, tag, summary: `Change ${one}`, body: change, answer: [200, answer], problems: unique ? [400, 404, 409] : [400, 404] },
  { method: "delete", path: `${path}/{id}`, tag, summary: `Delete ${one}`, answer: [200, "Deleted"], problems: [404] },
];

const tasks = collection({ path: "/tasks", tag: "Tasks", one: "a task", answer: "Task", create: "NewTask", change: "TaskChanges" }).map((e): Endpoint =>
  e.method === "put"
    ? {
        ...e,
        description: "Send only what changes. Finishing a repeating task adds the next one, and reopening it takes that one away. `today` is your own date, so the next one lands on the right day.",
        answer: [200, "TaskChange"],
      }
    : e
);
const entries = collection({ path: "/blocks", tag: "Calendar", one: "a calendar entry", answer: "CalendarEntry", create: "CalendarEntryDetails", change: "CalendarEntryDetails" }).map((e): Endpoint =>
  e.method === "get" ? { ...e, summary: "List the calendar between two days", query: "range", problems: [400] } : e
);

const endpoints: Endpoint[] = [
  { method: "get", path: "/health", tag: "Server", summary: "See if the server and its database are up", answer: [200, "Health"], problems: [503], open: true },

  { method: "post", path: "/auth/register", tag: "Account", summary: "Make an account and sign in", body: "Register", answer: [201, "User"], problems: [400, 409, 429], open: true },
  { method: "post", path: "/auth/login", tag: "Account", summary: "Sign in", description: "Sets the session cookie, which this page then sends by itself.", body: "Login", answer: [200, "User"], problems: [400, 401, 429], open: true },
  { method: "post", path: "/auth/logout", tag: "Account", summary: "Sign out", answer: [204, null], open: true },
  { method: "get", path: "/auth/me", tag: "Account", summary: "See who is signed in", answer: [200, "User"] },
  { method: "patch", path: "/users/me", tag: "Account", summary: "Change your name, theme or timer lengths", body: "ProfileChanges", answer: [200, "User"], problems: [400] },
  { method: "put", path: "/users/me/password", tag: "Account", summary: "Change your password", description: "Signs out your other devices.", body: "PasswordChange", answer: [204, null], problems: [400] },
  { method: "get", path: "/users/me/export", tag: "Account", summary: "Download everything in your account", answer: [200, "Backup"] },

  ...tasks,
  ...collection({ path: "/subjects", tag: "Subjects", one: "a subject", answer: "Subject", create: "NewSubject", change: "SubjectChanges", unique: true, links: false }),
  ...collection({ path: "/projects", tag: "Projects", one: "a project", answer: "Project", create: "NewProject", change: "ProjectChanges", unique: true, links: false }),
  ...entries,
  ...collection({ path: "/classes", tag: "Classes", one: "a repeating class", answer: "Class", create: "ClassDetails", change: "ClassDetails" }),
  ...collection({ path: "/exams", tag: "Exams", one: "an exam", answer: "Exam", create: "NewExam", change: "ExamChanges" }),
  ...collection({ path: "/notes", tag: "Notes", one: "a note", answer: "Note", create: "NewNote", change: "NoteChanges" }),

  { method: "get", path: "/sessions", tag: "Study time", summary: "List study sessions between two days", query: "range", answer: [200, "StudySession", "list"], problems: [400] },
  { method: "get", path: "/sessions/summary", tag: "Study time", summary: "Minutes for each day and subject", answer: [200, "DayTotal", "list"] },
  {
    method: "post",
    path: "/sessions",
    tag: "Study time",
    summary: "Save study time",
    description: "`key` is made by the app. Sending the same one again answers 200 with the session that was already saved.",
    body: "NewStudySession",
    answer: [201, "StudySession"],
    problems: [400],
  },
  { method: "delete", path: "/sessions/{id}", tag: "Study time", summary: "Delete a study session", answer: [200, "Deleted"], problems: [404] },

  { method: "post", path: "/trash/{id}/restore", tag: "Undo", summary: "Bring back something that was deleted", description: "Works for a day after deleting.", answer: [204, null], problems: [404, 409] },
];

const problemText: Record<number, string> = {
  400: "Something needs fixing. `fields` says what.",
  401: "Not signed in, or the session has ended",
  404: "It doesn't exist, or it belongs to someone else",
  409: "It clashes with something that is already there",
  429: "Too many attempts. Try again in 15 minutes.",
  503: "The database isn't available",
};

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: object) => ({ content: { "application/json": { schema } } });

const describeSchema = (schema: Schema) => {
  const { $schema: _, ...rest } = z.toJSONSchema(schema, { io: "input" });
  return rest;
};

const describeEndpoint = ({ method, path, tag, summary, description, body, query, answer: [status, name, list], problems = [], open }: Endpoint) => {
  const codes = [...new Set([...problems, ...(open ? [] : [401])])].sort();
  const parameters = [
    ...(path.includes("{id}") ? [{ name: "id", in: "path", required: true, schema: { type: "string", pattern: "^[0-9a-fA-F]{24}$" } }] : []),
    ...(query ? ["from", "to"].map((side) => ({ name: side, in: "query", required: true, description: "A day such as 2027-01-14", schema: { type: "string", format: "date" } })) : []),
  ];
  const schema = name && (list ? { type: "array", items: ref(name) } : ref(name));
  return {
    tags: [tag],
    summary,
    description,
    operationId: `${method}${path.replace(/[{}]/g, "").replace(/\/(\w)/g, (_, letter: string) => letter.toUpperCase())}`,
    ...(open ? { security: [] } : {}),
    ...(parameters.length ? { parameters } : {}),
    ...(body ? { requestBody: { required: true, content: { "application/json": { schema: ref(body), example: bodies[body].example } } } } : {}),
    responses: {
      [status]: { description: "Done", ...(schema ? json(schema) : {}) },
      ...Object.fromEntries(codes.map((code) => [code, { description: problemText[code], ...json(ref(path === "/health" ? "Health" : "Problem")) }])),
    },
  };
};

const paths: Record<string, Partial<Record<Method, object>>> = {};
for (const endpoint of endpoints) (paths[endpoint.path] ??= {})[endpoint.method] = describeEndpoint(endpoint);

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Study Planner API",
    version: "1.0.0",
    description: [
      "Everything the Study Planner app does goes through this API.",
      "To try it here, use **Sign in** under Account first. If you are already signed in to the app in this browser, that works here too. Trying something out changes your real data.",
      "Days such as `2027-01-14` and times such as `18:00` are in your own time zone. Every error looks like `Problem`.",
    ].join("\n\n"),
  },
  servers: [{ url: "/api" }],
  security: [{ session: [] }],
  tags: [...new Set(endpoints.map((e) => e.tag))].map((name) => ({ name })),
  paths,
  components: {
    securitySchemes: { session: { type: "apiKey", in: "cookie", name: SESSION_COOKIE } },
    schemas: Object.fromEntries([
      ...Object.entries(bodies).map(([name, { schema }]) => [name, describeSchema(schema)]),
      ...Object.entries(answers).map(([name, schema]) => [name, describeSchema(schema)]),
    ]),
  },
};
