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
  await a.post("/api/auth/register").send({ name: "Test", email, password: "a-long-password" }).expect(201);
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
    await agent.delete(`/api/subjects/${subject._id}`).expect(204);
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
    await agent.delete(`/api/tasks/${task._id}`).expect(204);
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

    await agent.delete(`/api/tasks/${task._id}`).expect(204);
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
