import type { Request, Response } from "express";
import Note from "../models/Note";
import { HttpError } from "../utils/httpError";
import { checkLinks } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { createNoteSchema, updateNoteSchema } from "../validation/planner";

const missing = () => new HttpError(404, "That note no longer exists");

export const getNotes = async (_req: Request, res: Response) => {
  res.json(await Note.find({ owner: res.locals.user._id }).sort({ updatedAt: -1 }));
};

export const createNote = async (req: Request, res: Response) => {
  const data = createNoteSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  res.status(201).json(await Note.create({ ...data, owner: res.locals.user._id }));
};

export const updateNote = async (req: Request, res: Response) => {
  const data = updateNoteSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, owner: res.locals.user._id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  );
  if (!note) throw missing();
  res.json(note);
};

export const deleteNote = async (req: Request, res: Response) => {
  const note = await Note.findOne({ _id: req.params.id, owner: res.locals.user._id });
  if (!note) throw missing();
  const undo = await keepCopy(res.locals.user._id, "note", note);
  await note.deleteOne();
  res.json({ undo });
};
