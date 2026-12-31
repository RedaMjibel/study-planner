import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app";
import { updateIndexes } from "../src/config/db";

export type Agent = ReturnType<typeof request.agent>;

/** Connects to the test database, and never to a real one: the tests empty it. */
export const connect = async () => {
  await mongoose.connect(process.env.MONGO_URI as string, { serverSelectionTimeoutMS: 5000 });
  if (!mongoose.connection.name.endsWith("-test")) throw new Error("Refusing to run: not a test database");
  await updateIndexes();
};
export const empty = async () => {
  for (const model of Object.values(mongoose.models)) await model.deleteMany({});
};

export const signUp = async (email: string) => {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send({ name: "Test", email, password: "a-long-password-1" }).expect(201);
  return agent;
};

/** One valid example of each kind of record. */
export const examples = {
  tasks: { title: "Essay", subtasks: [{ title: "Outline" }], dueDate: "2027-01-14", dueTime: "18:00" },
  subjects: { name: "Biology" },
  projects: { name: "Finals" },
  blocks: { title: "Study", day: "2027-01-14", start: 540, minutes: 60 },
  classes: { title: "Lecture", weekdays: [1, 3], start: 600, minutes: 90, from: "2027-01-04", skipped: ["2027-01-06"] },
  exams: { title: "Final", day: "2027-01-20", topics: [{ title: "Cells" }] },
  notes: { title: "Osmosis", body: "Water moves", resources: [{ title: "Video", url: "https://example.com" }] },
  sessions: { key: "one", day: "2027-01-14", startedAt: "2027-01-14T10:00:00Z", minutes: 25 },
};
