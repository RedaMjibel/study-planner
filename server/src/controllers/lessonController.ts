import type { Request, Response } from "express";
import Lesson from "../models/Lesson";
import { HttpError } from "../utils/httpError";
import { checkLinks } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { lessonSchema } from "../validation/planner";

const missing = () => new HttpError(404, "That class no longer exists");

export const getLessons = async (_req: Request, res: Response) => {
  res.json(await Lesson.find({ owner: res.locals.user._id }).sort({ start: 1 }));
};

export const createLesson = async (req: Request, res: Response) => {
  const data = lessonSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  res.status(201).json(await Lesson.create({ ...data, owner: res.locals.user._id }));
};

export const updateLesson = async (req: Request, res: Response) => {
  const data = lessonSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  const lesson = await Lesson.findOneAndUpdate(
    { _id: req.params.id, owner: res.locals.user._id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  );
  if (!lesson) throw missing();
  res.json(lesson);
};

export const deleteLesson = async (req: Request, res: Response) => {
  const lesson = await Lesson.findOne({ _id: req.params.id, owner: res.locals.user._id });
  if (!lesson) throw missing();
  const undo = await keepCopy(res.locals.user._id, "class", lesson);
  await lesson.deleteOne();
  res.json({ undo });
};
