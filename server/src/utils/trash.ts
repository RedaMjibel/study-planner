import type { HydratedDocument, Types } from "mongoose";
import Block from "../models/Block";
import Exam from "../models/Exam";
import Lesson from "../models/Lesson";
import Note from "../models/Note";
import Project from "../models/Project";
import Session from "../models/Session";
import Subject from "../models/Subject";
import Task from "../models/Task";
import Trash, { type TRASH_KINDS } from "../models/Trash";
import { HttpError } from "./httpError";
import { duplicateName } from "./owned";

type Kind = (typeof TRASH_KINDS)[number];
type Links = Partial<Record<"tasks" | "blocks" | "sessions" | "notes" | "lessons" | "exams", { _id: Types.ObjectId }[]>>;
type Item = Record<string, unknown> & { _id: Types.ObjectId };

/** Keeps a copy before something is deleted. Answers with the id that undoes it. */
export const keepCopy = async (
  owner: Types.ObjectId,
  kind: Kind,
  item: HydratedDocument<any>,
  { blocks = [], links = {} }: { blocks?: object[]; links?: Links } = {}
) => {
  const ids = Object.fromEntries(Object.entries(links).map(([name, found]) => [name, found.map((f) => f._id)]));
  const copy = await Trash.create({ owner, kind, item: item.toObject(), blocks, links: ids });
  return copy.id as string;
};

const restore = async (kind: Kind, item: Item) => {
  if (kind === "task") return new Task(item).save();
  if (kind === "subject") return new Subject(item).save();
  if (kind === "project") return new Project(item).save();
  if (kind === "block") return new Block(item).save();
  if (kind === "class") return new Lesson(item).save();
  if (kind === "exam") return new Exam(item).save();
  if (kind === "session") return new Session(item).save();
  // Keeps the day it was last edited.
  return new Note(item).save({ timestamps: false });
};

export const undoDelete = async (owner: Types.ObjectId, id: string) => {
  const copy = await Trash.findOne({ _id: id, owner }).lean();
  if (!copy) throw new HttpError(404, "This can't be undone any more");

  // Something it belonged to may have been deleted since.
  const relink = async (item: Item) => {
    if (item.subject && !(await Subject.exists({ _id: item.subject, owner }))) item.subject = null;
    if (item.project && !(await Project.exists({ _id: item.project, owner }))) item.project = null;
    if (item.task && !(await Task.exists({ _id: item.task, owner }))) item.task = null;
    return item;
  };

  const item = await relink(copy.item as Item);
  await restore(copy.kind, item).catch((err) => {
    if (err?.code !== 11000) throw err;
    if (copy.kind === "subject" || copy.kind === "project") return duplicateName(copy.kind)(err);
    throw new HttpError(409, "This has already been restored");
  });
  for (const block of copy.blocks) await new Block(await relink(block as Item)).save();

  // Only what is still unlinked, in case it was given something else meanwhile.
  const { tasks = [], blocks = [], sessions = [], notes = [], lessons = [], exams = [] } = copy.links ?? {};
  const linkTo = (ids: Types.ObjectId[], field: string) => [{ _id: { $in: ids }, owner, [field]: null }, { $set: { [field]: item._id } }] as const;
  const field = copy.kind;
  if (tasks.length) await Task.updateMany(...linkTo(tasks, field));
  if (blocks.length) await Block.updateMany(...linkTo(blocks, field));
  if (sessions.length) await Session.updateMany(...linkTo(sessions, field));
  if (lessons.length) await Lesson.updateMany(...linkTo(lessons, field));
  if (exams.length) await Exam.updateMany(...linkTo(exams, field));
  if (notes.length) await Note.updateMany(...linkTo(notes, field), { timestamps: false });

  await Trash.deleteOne({ _id: copy._id });
};
