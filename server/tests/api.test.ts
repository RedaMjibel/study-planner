import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../src/app";
import Task from "../src/models/Task";
import User from "../src/models/User";

const amina = { name: "Amina", email: "amina@example.com", password: "correct-horse-1" };
const youssef = { name: "Youssef", email: "youssef@example.com", password: "battery-staple-2" };

const signUp = async (person = amina) => {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send(person).expect(201);
  return agent;
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI as string, { serverSelectionTimeoutMS: 5000 });
  // These tests empty the database, so never let them near a real one.
  if (!mongoose.connection.name.endsWith("-test")) throw new Error("Refusing to run: not a test database");
  for (const model of Object.values(mongoose.models)) await model.init();
});

beforeEach(async () => {
  for (const model of Object.values(mongoose.models)) await model.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe("accounts", () => {
  it("registers, signs out and signs back in", async () => {
    const agent = await signUp();
    const me = await agent.get("/api/auth/me").expect(200);
    expect(me.body).toEqual({
      id: expect.any(String),
      name: "Amina",
      email: "amina@example.com",
      theme: "system",
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      showTour: true,
    });

    await agent.post("/api/auth/logout").expect(204);
    await agent.get("/api/auth/me").expect(401);

    await agent.post("/api/auth/login").send({ email: " AMINA@example.com ", password: amina.password }).expect(200);
    await agent.get("/api/auth/me").expect(200);
  });

  it("keeps the token in an httpOnly cookie and never returns the password", async () => {
    const res = await request(app).post("/api/auth/register").send(amina).expect(201);
    expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    const stored = await User.findOne({ email: amina.email }).select("+passwordHash");
    expect(stored?.passwordHash).not.toContain(amina.password);
  });

  it("explains which fields are wrong", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: " ", email: "nope", password: "short" }).expect(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["email", "name", "password"]);
  });

  it("refuses a second account with the same email", async () => {
    await signUp();
    const res = await request(app).post("/api/auth/register").send({ ...youssef, email: "Amina@Example.com" }).expect(409);
    expect(res.body.fields.email).toBeDefined();
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await signUp();
    const wrong = await request(app).post("/api/auth/login").send({ email: amina.email, password: "wrong-password" }).expect(401);
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "wrong-password" }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("refuses query objects in place of text", async () => {
    await signUp();
    await request(app).post("/api/auth/login").send({ email: { $ne: null }, password: { $ne: null } }).expect(400);
  });

  it("refuses a tampered session", async () => {
    await request(app).get("/api/auth/me").set("Cookie", "study_planner_session=abc.def.ghi").expect(401);
  });

  it("saves the name and theme, and ignores other fields", async () => {
    const agent = await signUp();
    const res = await agent.patch("/api/users/me").send({ name: "Amina B", theme: "dark", email: "x@example.com", sessionVersion: 9 }).expect(200);
    expect(res.body).toMatchObject({ name: "Amina B", theme: "dark", email: amina.email });
    await agent.get("/api/auth/me").expect(200);
  });

  it("signs out other devices when the password changes", async () => {
    const laptop = await signUp();
    const phone = request.agent(app);
    await phone.post("/api/auth/login").send(amina).expect(200);

    await laptop.put("/api/users/me/password").send({ currentPassword: "not-it", newPassword: "new-password-1" }).expect(400);
    await laptop.put("/api/users/me/password").send({ currentPassword: amina.password, newPassword: "new-password-1" }).expect(204);

    await laptop.get("/api/auth/me").expect(200);
    await phone.get("/api/auth/me").expect(401);
    await phone.post("/api/auth/login").send(amina).expect(401);
    await phone.post("/api/auth/login").send({ email: amina.email, password: "new-password-1" }).expect(200);
  });
});

describe("tasks", () => {
  it("needs a signed-in user", async () => {
    await request(app).get("/api/tasks").expect(401);
    await request(app).post("/api/tasks").send({ title: "Read" }).expect(401);
  });

  it("creates, lists, updates and deletes", async () => {
    const agent = await signUp();
    const { body: task } = await agent.post("/api/tasks").send({ title: "  Read chapter 4 ", dueDate: "2027-01-20" }).expect(201);
    expect(task).toMatchObject({ title: "Read chapter 4", status: "todo", priority: "medium", tags: [] });

    const { body: updated } = await agent.put(`/api/tasks/${task._id}`).send({ status: "done" }).expect(200);
    expect(updated.task).toMatchObject({ title: "Read chapter 4", status: "done", completedAt: expect.any(String) });

    await agent.delete(`/api/tasks/${task._id}`).expect(200);
    expect((await agent.get("/api/tasks").expect(200)).body).toEqual([]);
  });

  it("refuses an empty title and unknown values", async () => {
    const agent = await signUp();
    await agent.post("/api/tasks").send({}).expect(400);
    const { body: task } = await agent.post("/api/tasks").send({ title: "Read" }).expect(201);
    await agent.put(`/api/tasks/${task._id}`).send({ title: "   " }).expect(400);
    await agent.put(`/api/tasks/${task._id}`).send({ status: "later" }).expect(400);
  });

  it("answers 404 for tasks that don't exist", async () => {
    const agent = await signUp();
    await agent.put("/api/tasks/not-an-id").send({ title: "x" }).expect(404);
    await agent.delete(`/api/tasks/${new mongoose.Types.ObjectId()}`).expect(404);
  });

  it("keeps each account's tasks private", async () => {
    const first = await signUp();
    const second = await signUp(youssef);
    const { body: task } = await first.post("/api/tasks").send({ title: "Private" }).expect(201);

    expect((await second.get("/api/tasks").expect(200)).body).toEqual([]);
    await second.put(`/api/tasks/${task._id}`).send({ title: "Changed" }).expect(404);
    await second.delete(`/api/tasks/${task._id}`).expect(404);

    const { id } = (await second.get("/api/auth/me")).body;
    await first.put(`/api/tasks/${task._id}`).send({ owner: id }).expect(200);
    expect((await first.get("/api/tasks")).body).toHaveLength(1);
  });

  it("gives tasks from before accounts to the first person only", async () => {
    await Task.collection.insertOne({ title: "Old task", status: "todo", priority: "low", tags: [], createdAt: new Date() });
    const first = await signUp();
    const second = await signUp(youssef);
    expect((await first.get("/api/tasks")).body.map((t: { title: string }) => t.title)).toEqual(["Old task"]);
    expect((await second.get("/api/tasks")).body).toEqual([]);
  });
});
