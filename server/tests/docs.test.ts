import type { Router } from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import mongoose from "mongoose";
import type { z } from "zod";
import app, { privateRoutes } from "../src/app";
import * as answers from "../src/docs/answers";
import { bodies, openapi } from "../src/docs/openapi";
import authRoutes from "../src/routes/authRoutes";
import { type Agent, connect, empty, examples, signUp } from "./helpers";

let agent: Agent;
beforeAll(connect);
beforeEach(async () => {
  await empty();
  agent = await signUp("docs@example.com");
});
afterAll(() => mongoose.disconnect());

const routesOf = (path: string, router: Router) =>
  router.stack.flatMap(({ route }) => (route ? route.stack.map((layer) => `${layer.method} ${path}${route.path === "/" ? "" : route.path}`.replace(/:(\w+)/g, "{$1}")) : []));

it("describes every address of the API, and nothing that isn't there", () => {
  const real = [...routesOf("/auth", authRoutes), ...Object.entries(privateRoutes).flatMap(([path, router]) => routesOf(path, router)), "get /health"];
  const described = Object.entries(openapi.paths).flatMap(([path, methods]) => Object.keys(methods).map((method) => `${method} ${path}`));
  expect(described.sort()).toEqual([...new Set(real)].sort());
});

it("only points to schemas that exist", () => {
  const used = [...JSON.stringify(openapi).matchAll(/#\/components\/schemas\/(\w+)/g)].map((m) => m[1]);
  expect(used.length).toBeGreaterThan(50);
  expect(used.filter((name) => !(name in openapi.components.schemas))).toEqual([]);
});

it("fills in examples that work", () => {
  for (const [name, { schema, example }] of Object.entries(bodies)) expect(schema.safeParse(example).error, name).toBeUndefined();
});

// Kept by the server, and of no use to the app.
const internal = ["owner", "__v", "repeatDay", "nextTask"];
const matches = (schema: z.ZodObject, body: object) => {
  schema.parse(body);
  expect(Object.keys(body).filter((key) => !internal.includes(key) && !(key in schema.shape))).toEqual([]);
};

it("describes what the API really answers with", async () => {
  const add = async (path: keyof typeof examples) => (await agent.post(`/api/${path}`).send(examples[path]).expect(201)).body;
  matches(answers.User, (await agent.get("/api/auth/me").expect(200)).body);
  const task = await add("tasks");
  matches(answers.Task, task);
  matches(answers.Subject, await add("subjects"));
  matches(answers.Project, await add("projects"));
  matches(answers.CalendarEntry, await add("blocks"));
  matches(answers.Class, await add("classes"));
  matches(answers.Exam, await add("exams"));
  matches(answers.Note, await add("notes"));
  matches(answers.StudySession, await add("sessions"));
  matches(answers.DayTotal, (await agent.get("/api/sessions/summary").expect(200)).body[0]);
  matches(answers.Backup, (await agent.get("/api/users/me/export").expect(200)).body);
  matches(answers.TaskChange, (await agent.put(`/api/tasks/${task._id}`).send({ repeat: "daily", status: "done", today: "2027-01-14" }).expect(200)).body);
  matches(answers.Deleted, (await agent.delete(`/api/tasks/${task._id}`).expect(200)).body);
  matches(answers.Problem, (await agent.post("/api/tasks").send({}).expect(400)).body);
  matches(answers.Health, (await request(app).get("/api/health").expect(200)).body);
});

it("shows the page and the file", async () => {
  const page = await request(app).get("/api/docs/").expect(200);
  expect(page.text).toContain("Study Planner API");
  const file = await request(app).get("/api/docs/openapi.json").expect(200);
  expect(file.body.openapi).toBe("3.1.0");
});
