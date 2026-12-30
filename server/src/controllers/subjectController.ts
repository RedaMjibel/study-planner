import type { Request, Response } from "express";
import Block from "../models/Block";
import Exam from "../models/Exam";
import Lesson from "../models/Lesson";
import Note from "../models/Note";
import Session from "../models/Session";
import Subject from "../models/Subject";
import Task from "../models/Task";
import { HttpError } from "../utils/httpError";
import { duplicateName } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { createSubjectSchema, updateSubjectSchema } from "../validation/planner";

const missing = () => new HttpError(404, "That subject no longer exists");

export const getSubjects = async (_req: Request, res: Response) => {
  res.json(await Subject.find({ owner: res.locals.user._id }).sort({ name: 1 }));
};

export const createSubject = async (req: Request, res: Response) => {
  const data = createSubjectSchema.parse(req.body);
  const subject = await Subject.create({ ...data, owner: res.locals.user._id }).catch(duplicateName("subject"));
  res.status(201).json(subject);
};

export const updateSubject = async (req: Request, res: Response) => {
  const data = updateSubjectSchema.parse(req.body);
  const subject = await Subject.findOneAndUpdate(
    { _id: req.params.id, owner: res.locals.user._id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  ).catch(duplicateName("subject"));
  if (!subject) throw missing();
  res.json(subject);
};

export const deleteSubject = async (req: Request, res: Response) => {
  const owner = res.locals.user._id;
  const subject = await Subject.findOne({ _id: req.params.id, owner });
  if (!subject) throw missing();

  const used = { owner, subject: subject._id };
  const undo = await keepCopy(owner, "subject", subject, {
    links: {
      tasks: await Task.find(used).select("_id").lean(),
      blocks: await Block.find(used).select("_id").lean(),
      sessions: await Session.find(used).select("_id").lean(),
      notes: await Note.find(used).select("_id").lean(),
      lessons: await Lesson.find(used).select("_id").lean(),
      exams: await Exam.find(used).select("_id").lean(),
    },
  });

  await subject.deleteOne();
  const clear = { $set: { subject: null } };
  await Task.updateMany(used, clear);
  await Block.updateMany(used, clear);
  await Session.updateMany(used, clear);
  await Lesson.updateMany(used, clear);
  await Exam.updateMany(used, clear);
  await Note.updateMany(used, clear, { timestamps: false });
  res.json({ undo });
};
