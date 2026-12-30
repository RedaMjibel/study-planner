import type { Request, Response } from "express";
import Block from "../models/Block";
import Session from "../models/Session";
import Task, { type TaskDocument } from "../models/Task";
import { HttpError } from "../utils/httpError";
import { checkLinks } from "../utils/owned";
import { nextDueDay } from "../utils/repeat";
import { keepCopy } from "../utils/trash";
import { createTaskSchema, updateTaskSchema } from "../validation/task";

const taskMissing = () => new HttpError(404, "That task no longer exists");

// Every query includes the owner, so one account can never reach another's tasks.
const ownTask = (req: Request, res: Response) => ({
  _id: req.params.id,
  owner: res.locals.user._id,
});

/** Keeps the due date, time, repeat and reminder consistent with each other. */
const tidySchedule = (task: TaskDocument) => {
  if (!task.dueDate) {
    if (task.repeat !== "none") {
      const message = "Pick a due date so the task can repeat";
      throw new HttpError(400, message, { dueDate: message });
    }
    task.dueTime = null;
    task.reminder = "none";
  }
  if (!task.dueTime && task.reminder === "hour-before") task.reminder = "on-day";
};

const createNext = (task: TaskDocument, today: string) =>
  Task.create({
    owner: task.owner,
    title: task.title,
    description: task.description,
    priority: task.priority,
    tags: task.tags,
    subject: task.subject,
    project: task.project,
    subtasks: task.subtasks.map((s) => ({ title: s.title, done: false })),
    dueDate: nextDueDay(task.dueDate as string, task.repeat, today, task.repeatDay ?? undefined),
    dueTime: task.dueTime,
    reminder: task.reminder,
    repeat: task.repeat,
    repeatDay: task.repeatDay,
  });

export const getTasks = async (_req: Request, res: Response) => {
  const tasks = await Task.find({ owner: res.locals.user._id }).sort({ order: 1 });
  res.json(tasks);
};

export const createTask = async (req: Request, res: Response) => {
  const data = createTaskSchema.parse(req.body);
  const owner = res.locals.user._id;
  await checkLinks(owner, data);

  const task = new Task({ ...data, owner });
  if (task.status === "done") task.completedAt = new Date();
  if (task.dueDate) task.repeatDay = Number(task.dueDate.slice(8));
  tidySchedule(task);
  await task.save();
  res.status(201).json(task);
};

/**
 * Answers with the task, plus what changed around it: finishing a repeating
 * task adds the next one, and reopening it takes that one away again.
 */
export const updateTask = async (req: Request, res: Response) => {
  const { today, ...data } = updateTaskSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);

  const task = await Task.findOne(ownTask(req, res));
  if (!task) throw taskMissing();

  const wasDone = task.status === "done";
  if (data.dueDate && data.dueDate !== task.dueDate) task.repeatDay = Number(data.dueDate.slice(8));
  task.set(data);
  tidySchedule(task);

  const isDone = task.status === "done";
  let added: TaskDocument | undefined;
  let removed: string | undefined;

  if (isDone && !wasDone) {
    task.completedAt = new Date();
    if (task.repeat !== "none" && !task.nextTask) {
      added = await createNext(task, today ?? new Date().toISOString().slice(0, 10));
      task.nextTask = added._id;
    }
  }

  if (wasDone && !isDone) {
    task.completedAt = null;
    if (task.nextTask) {
      const next = await Task.findOneAndDelete({ _id: task.nextTask, owner: task.owner, status: "todo" });
      if (next) {
        removed = next.id;
        await Block.deleteMany({ owner: task.owner, task: next._id });
      }
      task.nextTask = null;
    }
  }

  await task.save();
  res.json({ task, added, removed });
};

export const deleteTask = async (req: Request, res: Response) => {
  const task = await Task.findOne(ownTask(req, res));
  if (!task) throw taskMissing();

  const used = { owner: task.owner, task: task._id };
  const undo = await keepCopy(task.owner, "task", task, {
    blocks: await Block.find(used).lean(),
    links: { sessions: await Session.find(used).select("_id").lean() },
  });

  // Its calendar time goes too. Study time that already happened stays.
  await task.deleteOne();
  await Block.deleteMany(used);
  await Session.updateMany(used, { $set: { task: null } });
  res.json({ undo });
};
