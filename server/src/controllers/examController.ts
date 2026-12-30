import type { Request, Response } from "express";
import Exam from "../models/Exam";
import { HttpError } from "../utils/httpError";
import { checkLinks } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { createExamSchema, updateExamSchema } from "../validation/planner";

const missing = () => new HttpError(404, "That exam no longer exists");

export const getExams = async (_req: Request, res: Response) => {
  res.json(await Exam.find({ owner: res.locals.user._id }).sort({ day: 1, time: 1 }));
};

export const createExam = async (req: Request, res: Response) => {
  const data = createExamSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  res.status(201).json(await Exam.create({ ...data, owner: res.locals.user._id }));
};

export const updateExam = async (req: Request, res: Response) => {
  const data = updateExamSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  const exam = await Exam.findOneAndUpdate(
    { _id: req.params.id, owner: res.locals.user._id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  );
  if (!exam) throw missing();
  res.json(exam);
};

export const deleteExam = async (req: Request, res: Response) => {
  const exam = await Exam.findOne({ _id: req.params.id, owner: res.locals.user._id });
  if (!exam) throw missing();
  const undo = await keepCopy(res.locals.user._id, "exam", exam);
  await exam.deleteOne();
  res.json({ undo });
};
