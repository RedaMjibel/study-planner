import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../src/app";
import { nextDueDay } from "../src/utils/repeat";

type Agent = ReturnType<typeof request.agent>;
let agent: Agent;
let other: Agent;

const signUp = async (email: string) => {
  const a = request.agent(app);
  await a.post("/api/auth/register").send({ name: "Test", email, password: "a-long-password-1" }).expect(201);
  return a;
};
const add = async (path: string, body: object, who = agent) => (await who.post(`/api/${path}`).send(body).expect(201)).body;
const list = async (path: string, who = agent) => (await who.get(`/api/${path}`).expect(200)).body;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI as string, { serverSelectionTimeoutMS: 5000 });
  if (!mongoose.connection.name.endsWith("-test")) throw new Error("Refusing to run: not a test database");
  for (const model of Object.values(mongoose.models)) await model.init();
});

beforeEach(async () => {
  for (const model of Object.values(mongoose.models)) await model.deleteMany({});
  agent = await signUp("first@example.com");
  other = await signUp("second@example.com");
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe("repeating dates", () => {
  it("moves on by a day, week or month", () => {
    expect(nextDueDay("2027-01-14", "daily", "2027-01-14")).toBe("2027-01-15");
    expect(nextDueDay("2027-01-14", "weekly", "2027-01-14")).toBe("2027-01-21");
    expect(nextDueDay("2027-12-14", "monthly", "2027-12-14")).toBe("2028-01-14");
  });

  it("skips days that were missed, and keeps an early finish on schedule", () => {
    expect(nextDueDay("2027-01-04", "weekly", "2027-01-20")).toBe("2027-01-25");
    expect(nextDueDay("2027-01-21", "weekly", "2027-01-14")).toBe("2027-01-28");
  });

  it("keeps the 31st after a short month", () => {
    expect(nextDueDay("2027-01-31", "monthly", "2027-01-31", 31)).toBe("2027-02-28");
    expect(nextDueDay("2027-02-28", "monthly", "2027-02-28", 31)).toBe("2027-03-31");
  });
});

describe("task details", () => {
  it("saves subtasks, tags, subject, project, due date and reminder", async () => {
    const subject = await add("subjects", { name: "Physics", color: "orange" });
    const project = await add("projects", { name: "Coursework", category: "School" });
    const task = await add("tasks", {
      title: "Lab report",
      subject: subject._id,
      project: project._id,
      tags: ["writing", "writing", "graded"],
      subtasks: [{ title: "Plan" }, { title: "Write" }],
      dueDate: "2027-01-15",
      dueTime: "23:59",
      reminder: "day-before",
    });
    expect(task).toMatchObject({ subject: subject._id, project: project._id, tags: ["writing", "graded"], dueDate: "2027-01-15", dueTime: "23:59" });

    const subtasks = task.subtasks.map((s: object, i: number) => ({ ...s, done: i === 0 }));
    const { body } = await agent.put(`/api/tasks/${task._id}`).send({ subtasks }).expect(200);
    expect(body.task.subtasks.map((s: { _id: string; done: boolean }) => [s._id, s.done])).toEqual([
      [task.subtasks[0]._id, true],
      [task.subtasks[1]._id, false],
    ]);
  });

  it("clears the time and reminder with the due date, and refuses bad dates", async () => {
    const task = await add("tasks", { title: "Read", dueDate: "2027-01-15", dueTime: "10:00", reminder: "hour-before" });
    const { body } = await agent.put(`/api/tasks/${task._id}`).send({ dueDate: null }).expect(200);
    expect(body.task).toMatchObject({ dueDate: null, dueTime: null, reminder: "none" });
    await agent.post("/api/tasks").send({ title: "x", dueDate: "2027-02-30" }).expect(400);
    await agent.post("/api/tasks").send({ title: "x", dueDate: "2027-02-20", dueTime: "25:00" }).expect(400);
    const noDate = await agent.post("/api/tasks").send({ title: "x", repeat: "daily" }).expect(400);
    expect(noDate.body.fields.dueDate).toBeDefined();
  });

  it("adds the next repeating task once, and takes it back when reopened", async () => {
    const task = await add("tasks", { title: "Vocabulary", repeat: "daily", dueDate: "2027-01-14", subtasks: [{ title: "Words", done: true }] });
    const done = (await agent.put(`/api/tasks/${task._id}`).send({ status: "done", today: "2027-01-14" }).expect(200)).body;
    expect(done.added).toMatchObject({ title: "Vocabulary", dueDate: "2027-01-15", status: "todo", repeat: "daily" });
    expect(done.added.subtasks[0].done).toBe(false);

    await agent.put(`/api/tasks/${task._id}`).send({ status: "done", title: "Vocab" }).expect(200);
    expect(await list("tasks")).toHaveLength(2);

    const reopened = (await agent.put(`/api/tasks/${task._id}`).send({ status: "todo" }).expect(200)).body;
    expect(reopened.removed).toBe(done.added._id);
    expect(reopened.task.completedAt).toBeNull();
    expect(await list("tasks")).toHaveLength(1);
  });

  it("refuses links to another account's subject, project or task", async () => {
    const subject = await add("subjects", { name: "Physics" }, other);
    const project = await add("projects", { name: "Coursework" }, other);
    const task = await add("tasks", { title: "Private" }, other);
    await agent.post("/api/tasks").send({ title: "x", subject: subject._id }).expect(400);
    await agent.post("/api/tasks").send({ title: "x", project: project._id }).expect(400);
    await agent.post("/api/notes").send({ title: "x", subject: subject._id }).expect(400);
    await agent.post("/api/blocks").send({ title: "x", day: "2027-01-14", start: 600, minutes: 60, task: task._id }).expect(400);
  });
});

describe("subjects and projects", () => {
  it("refuses the same name twice, but only within one account", async () => {
    await add("subjects", { name: "Maths" });
    await agent.post("/api/subjects").send({ name: "Maths" }).expect(409);
    await add("subjects", { name: "Maths" }, other);
    await add("projects", { name: "Exams" });
    await agent.post("/api/projects").send({ name: "Exams" }).expect(409);
  });

  it("leaves tasks, notes and calendar in place when a subject is deleted", async () => {
    const subject = await add("subjects", { name: "Maths" });
    await add("tasks", { title: "Problem set", subject: subject._id });
    await add("notes", { title: "Formulas", subject: subject._id });
    await add("blocks", { title: "Lecture", day: "2027-01-14", start: 780, minutes: 90, subject: subject._id });
    await agent.delete(`/api/subjects/${subject._id}`).expect(200);
    expect((await list("tasks"))[0].subject).toBeNull();
    expect((await list("notes"))[0].subject).toBeNull();
    expect((await list("blocks?from=2027-01-01&to=2027-01-31"))[0].subject).toBeNull();
  });
});

describe("calendar", () => {
  it("lists only the days asked for and refuses entries past midnight", async () => {
    const block = await add("blocks", { title: "Lecture", day: "2027-01-14", start: 780, minutes: 90 });
    await add("blocks", { title: "Later", day: "2027-02-14", start: 780, minutes: 90 });
    expect(await list("blocks?from=2027-01-11&to=2027-01-17")).toHaveLength(1);
    await agent.get("/api/blocks").expect(400);
    await agent.post("/api/blocks").send({ title: "Late", day: "2027-01-14", start: 1400, minutes: 60 }).expect(400);
    const moved = await agent.put(`/api/blocks/${block._id}`).send({ title: "Lecture", day: "2027-01-15", start: 600, minutes: 60 }).expect(200);
    expect(moved.body).toMatchObject({ day: "2027-01-15", start: 600 });
  });

  it("removes a task's calendar time with the task", async () => {
    const task = await add("tasks", { title: "Essay" });
    await add("blocks", { title: "Essay", day: "2027-01-14", start: 600, minutes: 60, task: task._id });
    await agent.delete(`/api/tasks/${task._id}`).expect(200);
    expect(await list("blocks?from=2027-01-01&to=2027-01-31")).toEqual([]);
  });
});

describe("study sessions", () => {
  const session = { key: "a", title: "Reading", day: "2027-01-14", startedAt: "2027-01-14T08:00:00Z", minutes: 25 };

  it("takes the subject from the task and saves each session once", async () => {
    const subject = await add("subjects", { name: "English" });
    const task = await add("tasks", { title: "Vocabulary", subject: subject._id });
    await add("sessions", { ...session, task: task._id });
    await agent.post("/api/sessions").send({ ...session, task: task._id }).expect(200);
    await add("sessions", { ...session, key: "b", minutes: 20, task: task._id });
    expect(await list("sessions/summary")).toEqual([{ day: "2027-01-14", subject: subject._id, minutes: 45 }]);

    await agent.delete(`/api/tasks/${task._id}`).expect(200);
    const kept = await list("sessions?from=2027-01-14&to=2027-01-14");
    expect(kept.map((s: { title: string; task: null }) => [s.title, s.task])).toEqual([["Vocabulary", null], ["Vocabulary", null]]);
  });

  it("still counts the time when the task was deleted meanwhile", async () => {
    await add("sessions", { ...session, task: String(new mongoose.Types.ObjectId()) });
    expect(await list("sessions/summary")).toHaveLength(1);
  });
});

describe("notes", () => {
  it("saves notes with web links only", async () => {
    const note = await add("notes", { title: "Pendulum", body: "T = 2π√(L/g)", resources: [{ title: "Lecture", url: "https://example.com/a" }] });
    expect(note.resources[0].url).toBe("https://example.com/a");
    await agent.post("/api/notes").send({ title: "x", resources: [{ title: "Bad", url: "javascript:alert(1)" }] }).expect(400);
  });
});

it("keeps every kind of record private", async () => {
  const records = {
    subjects: { name: "Maths" },
    projects: { name: "Exams" },
    notes: { title: "Note" },
    blocks: { title: "Lecture", day: "2027-01-14", start: 600, minutes: 60 },
    classes: lesson,
    exams: { title: "Final", day: "2027-02-01" },
  };
  for (const [path, body] of Object.entries(records)) {
    const { _id } = await add(path, body);
    const range = path === "blocks" ? "?from=2027-01-01&to=2027-01-31" : "";
    expect(await list(path + range, other)).toEqual([]);
    await other.put(`/api/${path}/${_id}`).send(body).expect(404);
    await other.delete(`/api/${path}/${_id}`).expect(404);
    expect(await list(path + range)).toHaveLength(1);
    await request(app).get(`/api/${path}`).expect(401);
  }
});

const lesson = { title: "Maths lecture", weekdays: [3, 1, 3], start: 540, minutes: 90, from: "2027-01-04" };

describe("classes", () => {
  it("saves a repeating class with sensible defaults", async () => {
    const saved = await add("classes", { ...lesson, place: "Room 12" });
    expect(saved).toMatchObject({ weekdays: [1, 3], everyWeeks: 1, until: null, skipped: [], place: "Room 12", teacher: "" });
    const { _id } = saved;
    await agent.put(`/api/classes/${_id}`).send({ ...lesson, everyWeeks: 2, skipped: ["2027-01-18"] }).expect(200);
    expect((await list("classes"))[0]).toMatchObject({ everyWeeks: 2, skipped: ["2027-01-18"] });
  });

  it("refuses times and dates that can't be right", async () => {
    const fields = async (change: object) => Object.keys((await agent.post("/api/classes").send({ ...lesson, ...change }).expect(400)).body.fields);
    expect(await fields({ weekdays: [] })).toEqual(["weekdays"]);
    expect(await fields({ start: 1400 })).toEqual(["minutes"]);
    expect(await fields({ until: "2027-01-01" })).toEqual(["until"]);
    expect(await fields({ everyWeeks: 3 })).toEqual(["everyWeeks"]);
  });
});

describe("exams", () => {
  it("keeps chapters and how well they are known", async () => {
    const exam = await add("exams", { title: "Final", day: "2027-02-01", topics: [{ title: "Limits" }, { title: "Series", level: "known" }] });
    expect(exam.topics.map((t: { level: string }) => t.level)).toEqual(["to-learn", "known"]);
    const topics = exam.topics.map((t: object) => ({ ...t, level: "learning" }));
    const { body } = await agent.put(`/api/exams/${exam._id}`).send({ topics }).expect(200);
    expect(body).toMatchObject({ title: "Final", day: "2027-02-01" });
    expect(body.topics[0]).toMatchObject({ _id: exam.topics[0]._id, level: "learning" });
    await agent.post("/api/exams").send({ title: "No day" }).expect(400);
  });
});

describe("undoing a delete", () => {
  const remove = async (path: string) => (await agent.delete(`/api/${path}`).expect(200)).body.undo as string;
  const undo = (id: string, who = agent) => who.post(`/api/trash/${id}/restore`);
  const at = "2027-01-14T10:00:00.000Z";

  it("brings back a task with its calendar time and study time", async () => {
    const task = await add("tasks", { title: "Essay", tags: ["draft"], subtasks: [{ title: "Outline", done: true }], dueDate: "2027-01-20" });
    const block = await add("blocks", { title: "Essay", task: task._id, day: "2027-01-14", start: 600, minutes: 60 });
    const session = await add("sessions", { key: "k1", day: "2027-01-14", startedAt: at, minutes: 25, task: task._id });

    const id = await remove(`tasks/${task._id}`);
    expect(await list("tasks")).toEqual([]);
    await undo(id).expect(204);

    expect(await list("tasks")).toEqual([task]);
    expect(await list("blocks?from=2027-01-01&to=2027-01-31")).toEqual([block]);
    expect((await list("sessions?from=2027-01-14&to=2027-01-14"))[0]).toMatchObject({ _id: session._id, task: task._id });
    await undo(id).expect(404);
  });

  it("gives a subject back to what used it, unless that has a new one", async () => {
    const subject = await add("subjects", { name: "Physics" });
    const other = await add("subjects", { name: "Maths" });
    const kept = await add("tasks", { title: "Kept", subject: subject._id });
    const moved = await add("tasks", { title: "Moved", subject: subject._id });
    const note = await add("notes", { title: "Formulas", subject: subject._id });

    const id = await remove(`subjects/${subject._id}`);
    await agent.put(`/api/tasks/${moved._id}`).send({ subject: other._id }).expect(200);
    await undo(id).expect(204);

    const tasks = await list("tasks");
    expect(tasks.find((t: { _id: string }) => t._id === kept._id).subject).toBe(subject._id);
    expect(tasks.find((t: { _id: string }) => t._id === moved._id).subject).toBe(other._id);
    expect(await list("notes")).toEqual([note]);
  });

  it("restores projects, notes, calendar entries and sessions", async () => {
    const project = await add("projects", { name: "Finals" });
    const task = await add("tasks", { title: "Revise", project: project._id });
    const note = await add("notes", { title: "Plan" });
    const block = await add("blocks", { title: "Gym", day: "2027-01-14", start: 600, minutes: 30 });
    const session = await add("sessions", { key: "k2", day: "2027-01-14", startedAt: at, minutes: 25 });

    for (const path of [`projects/${project._id}`, `notes/${note._id}`, `blocks/${block._id}`, `sessions/${session._id}`]) {
      await undo(await remove(path)).expect(204);
    }
    expect(await list("projects")).toEqual([project]);
    expect(await list("tasks")).toEqual([task]);
    expect(await list("notes")).toEqual([note]);
    expect(await list("blocks?from=2027-01-14&to=2027-01-14")).toEqual([block]);
    expect(await list("sessions?from=2027-01-14&to=2027-01-14")).toEqual([session]);
  });

  it("restores classes and exams, also with their subject", async () => {
    const subject = await add("subjects", { name: "Maths" });
    const taught = await add("classes", { ...lesson, subject: subject._id });
    const exam = await add("exams", { title: "Final", day: "2027-02-01", subject: subject._id, topics: [{ title: "Limits" }] });

    for (const path of [`classes/${taught._id}`, `exams/${exam._id}`]) await undo(await remove(path)).expect(204);
    const id = await remove(`subjects/${subject._id}`);
    expect((await list("classes"))[0].subject).toBeNull();
    expect((await list("exams"))[0].subject).toBeNull();
    await undo(id).expect(204);
    expect(await list("classes")).toEqual([taught]);
    expect(await list("exams")).toEqual([exam]);
  });

  it("copes with a taken name and with links that are gone", async () => {
    const subject = await add("subjects", { name: "Physics" });
    const note = await add("notes", { title: "Formulas", subject: subject._id });
    const undoNote = await remove(`notes/${note._id}`);
    const undoSubject = await remove(`subjects/${subject._id}`);
    await add("subjects", { name: "Physics" });

    await undo(undoSubject).expect(409);
    await undo(undoNote).expect(204);
    expect((await list("notes"))[0].subject).toBeNull();
  });

  it("belongs to one account", async () => {
    const note = await add("notes", { title: "Private" });
    const id = await remove(`notes/${note._id}`);
    await undo(id, other).expect(404);
    expect(await list("notes", other)).toEqual([]);
    await undo(id).expect(204);
  });
});

describe("backup", () => {
  it("holds everything in the account and nothing private or from others", async () => {
    await add("subjects", { name: "Physics" });
    await add("tasks", { title: "Mine" });
    await add("notes", { title: "Formulas" });
    await add("classes", lesson);
    await add("exams", { title: "Final", day: "2027-02-01" });
    await add("tasks", { title: "Theirs" }, other);

    const res = await agent.get("/api/users/me/export").expect(200);
    expect(res.headers["content-disposition"]).toContain("study-planner-backup.json");
    expect(res.body.profile.email).toBe("first@example.com");
    expect(res.body.tasks.map((t: { title: string }) => t.title)).toEqual(["Mine"]);
    for (const part of ["notes", "classes", "exams"]) expect(res.body[part]).toHaveLength(1);
    expect(res.text).not.toMatch(/passwordHash|"owner"/);
    await request(app).get("/api/users/me/export").expect(401);
  });
});
