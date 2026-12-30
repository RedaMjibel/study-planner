import type { Request, Response } from "express";
import Block from "../models/Block";
import Exam from "../models/Exam";
import Lesson from "../models/Lesson";
import Note from "../models/Note";
import Project from "../models/Project";
import Session from "../models/Session";
import Subject from "../models/Subject";
import Task from "../models/Task";
import { publicUser } from "../models/User";

/** Everything in the account, as one JSON file. */
export const exportAccount = async (_req: Request, res: Response) => {
  const mine = { owner: res.locals.user._id };
  const plain = "-owner -__v";
  const [subjects, projects, tasks, notes, calendar, classes, exams, studySessions] = await Promise.all([
    Subject.find(mine).select(plain).sort({ name: 1 }),
    Project.find(mine).select(plain).sort({ name: 1 }),
    Task.find(mine).select(plain).sort({ createdAt: 1 }),
    Note.find(mine).select(plain).sort({ createdAt: 1 }),
    Block.find(mine).select(plain).sort({ day: 1, start: 1 }),
    Lesson.find(mine).select(plain).sort({ from: 1, start: 1 }),
    Exam.find(mine).select(plain).sort({ day: 1 }),
    Session.find(mine).select(`${plain} -key`).sort({ startedAt: 1 }),
  ]);
  res.attachment("study-planner-backup.json");
  res.json({ exportedAt: new Date(), profile: publicUser(res.locals.user), subjects, projects, tasks, notes, calendar, classes, exams, studySessions });
};
