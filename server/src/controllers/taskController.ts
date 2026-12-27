import type { Request, Response } from "express";
import Task from "../models/Task";
import { HttpError } from "../utils/httpError";
import { createTaskSchema, updateTaskSchema } from "../validation/task";

const taskMissing = () => new HttpError(404, "That task no longer exists");

// Every query includes the owner, so one account can never reach another's tasks.
const ownTask = (req: Request, res: Response) => ({
  _id: req.params.id,
  owner: res.locals.user._id,
});

export const getTasks = async (_req: Request, res: Response) => {
  const tasks = await Task.find({ owner: res.locals.user._id }).sort({ createdAt: -1 });
  res.json(tasks);
};

export const createTask = async (req: Request, res: Response) => {
  const data = createTaskSchema.parse(req.body);
  const task = await Task.create({ ...data, owner: res.locals.user._id });
  res.status(201).json(task);
};

export const updateTask = async (req: Request, res: Response) => {
  const data = updateTaskSchema.parse(req.body);
  const task = await Task.findOneAndUpdate(ownTask(req, res), { $set: data }, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!task) throw taskMissing();
  res.json(task);
};

export const deleteTask = async (req: Request, res: Response) => {
  const task = await Task.findOneAndDelete(ownTask(req, res));
  if (!task) throw taskMissing();
  res.status(204).end();
};
