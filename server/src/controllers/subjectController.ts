import type { Request, Response } from "express";
import Block from "../models/Block";
import Note from "../models/Note";
import Session from "../models/Session";
import Subject from "../models/Subject";
import Task from "../models/Task";
import { HttpError } from "../utils/httpError";
import { duplicateName } from "../utils/owned";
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
  const subject = await Subject.findOneAndDelete({ _id: req.params.id, owner });
  if (!subject) throw missing();

  const used = { owner, subject: subject._id };
  const clear = { $set: { subject: null } };
  await Task.updateMany(used, clear);
  await Block.updateMany(used, clear);
  await Session.updateMany(used, clear);
  await Note.updateMany(used, clear, { timestamps: false });
  res.status(204).end();
};
