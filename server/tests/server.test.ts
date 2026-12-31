import express from "express";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "../src/app";
import { updateIndexes } from "../src/config/db";
import { errorHandler } from "../src/middleware/errors";
import { requestId } from "../src/middleware/requests";
import Note from "../src/models/Note";
import Session from "../src/models/Session";
import Task from "../src/models/Task";
import { type Agent, connect, empty, examples, signUp } from "./helpers";

let agent: Agent;
beforeAll(connect);
beforeEach(async () => {
  await empty();
  agent = await signUp("first@example.com");
});
afterAll(() => mongoose.disconnect());

describe("checking what is sent", () => {
  it("explains problems in plain words", async () => {
    const send = async (path: string, body: object | string) => (await agent.post(`/api/${path}`).set("Content-Type", "application/json").send(body).expect(400)).body;
    expect((await agent.post("/api/tasks").expect(400)).body.message).toBe("Send the details as a JSON object");
    expect((await send("tasks", [])).message).toBe("Send the details as a JSON object");
    expect((await send("tasks", "{oops")).message).toBe("The request isn't valid JSON");
    expect((await send("tasks", { title: "x", status: "nope" })).fields.status).toBe("Choose one of: todo, in-progress, done");
    expect((await send("blocks", { ...examples.blocks, start: "9" })).fields.start).toBe("Use a whole number");
    expect((await send("blocks", { ...examples.blocks, start: undefined })).fields.start).toBe("This is required");
    expect((await send("classes", { ...examples.classes, minutes: 1 })).fields.minutes).toBe("Use at least 5 minutes");
  });

  it("refuses passwords made of only numbers or only symbols", async () => {
    const register = (password: string) => request(app).post("/api/auth/register").send({ name: "x", email: `p${Math.random()}@example.com`, password });
    for (const password of ["12345678", "!!!!!!!!", "@#$%^&*()", "        ", "ab cdefgh"]) {
      const res = await register(password).expect(400);
      expect(res.body.fields.password, password).toMatch(/letters|spaces/);
    }
    await register("abcdefgh").expect(400);
    await register("12345abc").expect(201);
    await register("abc!!!!!").expect(201);
    await register("пароль12").expect(201);
  });

  it("refuses far-off years, which could keep the server busy for seconds", async () => {
    for (const dueDate of ["0001-01-01", "1999-12-31", "2101-01-01"]) {
      const res = await agent.post("/api/tasks").send({ title: "x", dueDate, repeat: "daily" }).expect(400);
      expect(res.body.fields.dueDate).toBe("Use a year from 2000 to 2100");
    }
    const task = (await agent.post("/api/tasks").send({ title: "x", dueDate: "2027-01-01", repeat: "daily" }).expect(201)).body;
    await agent.put(`/api/tasks/${task._id}`).send({ status: "done", today: "9999-12-30" }).expect(400);
  });

  it("refuses a range that ends before it starts, and lists with the same id twice", async () => {
    await agent.get("/api/blocks?from=2027-02-01&to=2027-01-01").expect(400);
    await agent.get("/api/blocks?from=2027-02-01&to=2027-02-01").expect(200);
    const _id = "a".repeat(24);
    await agent.post("/api/exams").send({ ...examples.exams, topics: [{ _id, title: "One" }, { _id, title: "Two" }] }).expect(400);
    await agent.post("/api/tasks").send({ title: "x", subtasks: [{ _id, title: "One" }, { _id, title: "Two" }] }).expect(400);
  });

  it("takes the longest note in any alphabet, and refuses what is far too large", async () => {
    const body = "学".repeat(50000);
    expect((await agent.post("/api/notes").send({ title: "Long", body }).expect(201)).body.body).toBe(body);
    const res = await agent.post("/api/notes").send({ title: "Long", body: "学".repeat(400000) }).expect(413);
    expect(res.body.message).toBe("That is too large to save");
  });
});

describe("who can reach what", () => {
  const id = "a".repeat(24);
  const others = Object.keys(examples) as (keyof typeof examples)[];

  it("needs a session for everything but signing in", async () => {
    for (const path of others) {
      await request(app).get(`/api/${path}?from=2027-01-01&to=2027-01-02`).expect(401);
      await request(app).post(`/api/${path}`).send(examples[path]).expect(401);
      await request(app).delete(`/api/${path}/${id}`).expect(401);
      if (path !== "sessions") await request(app).put(`/api/${path}/${id}`).send(examples[path]).expect(401);
    }
    await request(app).get("/api/sessions/summary").expect(401);
    await request(app).get("/api/users/me/export").expect(401);
    await request(app).patch("/api/users/me").send({ name: "x" }).expect(401);
    await request(app).put("/api/users/me/password").send({}).expect(401);
    await request(app).post(`/api/trash/${id}/restore`).expect(401);
  });

  it("answers 404 for another account's records, and leaves them alone", async () => {
    const other = await signUp("second@example.com");
    for (const path of others) {
      const mine = (await agent.post(`/api/${path}`).send(examples[path]).expect(201)).body;
      if (path !== "sessions") await other.put(`/api/${path}/${mine._id}`).send({ ...examples[path], title: "Changed", name: "Changed" }).expect(404);
      await other.delete(`/api/${path}/${mine._id}`).expect(404);
      const range = "?from=2027-01-01&to=2027-12-31";
      expect((await other.get(`/api/${path}${range}`).expect(200)).body).toEqual([]);
      const kept = (await agent.get(`/api/${path}${range}`).expect(200)).body;
      expect(kept).toHaveLength(1);
      expect(kept[0]).toEqual(mine);
    }
  });

  it("slows down password guessing", async () => {
    // An address of its own, so the other tests aren't blocked.
    const guess = () => request(guarded).post("/api/auth/login").set("X-Forwarded-For", "203.0.113.7").send({ email: "first@example.com", password: "wrong" });
    const guarded = express().set("trust proxy", 1).use(app);
    const answers = [];
    for (let i = 0; i < 21; i++) answers.push(await guess());
    expect(answers[0].status).toBe(401);
    expect(answers.at(-1)?.status).toBe(429);
    expect(answers.at(-1)?.body.message).toMatch(/15 minutes/);
  });
});

describe("errors", () => {
  /** What the API answers when a request runs into this error. */
  const answerTo = async (error: unknown) => {
    const broken = express();
    broken.use(requestId);
    broken.get("/api/tasks", () => {
      throw error;
    });
    broken.use(errorHandler);
    return request(broken).get("/api/tasks?secret=1");
  };

  it("hides the cause of an unknown error, and logs it with the same number", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await answerTo(new Error("password in the connection string"));
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: "Something went wrong on the server", requestId: res.headers["x-request-id"] });
    expect(log.mock.calls[0][0]).toContain(`500 GET /api/tasks ${res.body.requestId}`);
    expect(log.mock.calls[0][0]).not.toContain("secret");
    log.mockRestore();
  });

  it("recognizes what the database reports", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await answerTo(Object.assign(new Error(), { code: 11000 }))).status).toBe(409);
    expect((await answerTo(new mongoose.mongo.MongoNetworkError("lost"))).status).toBe(503);
    log.mockRestore();
  });

  it("notices when two tabs change the same task at once", async () => {
    const saved = await Task.create({ owner: new mongoose.Types.ObjectId(), title: "x", subtasks: [{ title: "a" }, { title: "b" }] });
    const one = await Task.findById(saved._id).orFail();
    const two = await Task.findById(saved._id).orFail();
    one.set({ subtasks: [{ title: "c" }] });
    await one.save();
    two.subtasks[1].done = true;
    const error = await two.save().catch((err) => err);
    expect((await answerTo(error)).status).toBe(409);
  });

  it("answers at once with 503 while the database is away, and recovers", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await mongoose.disconnect();
    const res = await agent.get("/api/tasks").expect(503);
    expect(res.body.message).toMatch(/database/);
    expect((await request(app).get("/api/health").expect(503)).body).toEqual({ status: "unavailable", database: "disconnected" });
    await connect();
    await agent.get("/api/tasks").expect(200);
    log.mockRestore();
  });
});

describe("the database", () => {
  const stages = (plan: any): string[] => [plan.stage, ...(plan.inputStage ? stages(plan.inputStage) : [])];
  const planOf = async (query: any) => stages((await query.explain("queryPlanner")).queryPlanner.winningPlan);

  it("lists tasks and notes from an index, already in order", async () => {
    const owner = new mongoose.Types.ObjectId();
    for (const query of [Task.find({ owner }).sort({ order: 1 }), Note.find({ owner }).sort({ updatedAt: -1 })]) {
      const plan = await planOf(query);
      expect(plan).toContain("IXSCAN");
      expect(plan).not.toContain("SORT");
    }
  });

  it("adds up study time from the index alone", async () => {
    const plan = await planOf(Session.find({ owner: new mongoose.Types.ObjectId() }).select("-_id day subject minutes").sort({ day: 1, subject: 1 }));
    expect(plan).toContain("PROJECTION_COVERED");
    expect(plan).not.toContain("FETCH");
  });

  it("adds up study time by day and subject", async () => {
    const subject = (await agent.post("/api/subjects").send({ name: "Maths" }).expect(201)).body._id;
    const study = (key: string, day: string, minutes: number, about: string | null) =>
      agent.post("/api/sessions").send({ ...examples.sessions, key, day, minutes, subject: about }).expect(201);
    await study("a", "2027-01-15", 10, subject);
    await study("b", "2027-01-14", 25, subject);
    await study("c", "2027-01-14", 30, subject);
    await study("d", "2027-01-14", 5, null);
    expect((await agent.get("/api/sessions/summary").expect(200)).body).toEqual([
      { day: "2027-01-14", subject: null, minutes: 5 },
      { day: "2027-01-14", subject, minutes: 55 },
      { day: "2027-01-15", subject, minutes: 10 },
    ]);
  });

  it("removes the indexes of older versions, and keeps the rest", async () => {
    await Session.collection.createIndex({ owner: 1, day: 1 });
    await Session.collection.createIndex({ title: 1 });
    await updateIndexes();
    await updateIndexes();
    const names = Object.keys(await Session.collection.indexInformation());
    expect(names).toEqual(expect.arrayContaining(["owner_1_day_1_subject_1_minutes_1", "owner_1_key_1", "title_1"]));
    expect(names).not.toContain("owner_1_day_1");
    await Session.collection.dropIndex("title_1");
  });
});
