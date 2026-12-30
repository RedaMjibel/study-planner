import type { Request, Response } from "express";
import Session from "../models/Session";
import Task from "../models/Task";
import { HttpError } from "../utils/httpError";
import { checkLinks } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { rangeQuery } from "../validation/common";
import { sessionSchema } from "../validation/planner";

export const getSessions = async (req: Request, res: Response) => {
  const { from, to } = rangeQuery.parse(req.query);
  res.json(await Session.find({ owner: res.locals.user._id, day: { $gte: from, $lte: to } }).sort({ startedAt: 1 }));
};

/** Minutes per day and subject since the start, for goals, streaks and charts. */
export const getSummary = async (_req: Request, res: Response) => {
  // Without the _id, everything asked for is in the index. Adding up here measured faster than $group.
  const sessions = await Session.find({ owner: res.locals.user._id }).select("-_id day subject minutes").sort({ day: 1, subject: 1 }).lean();
  const totals = new Map<string, { day: string; subject: string | null; minutes: number }>();
  for (const s of sessions) {
    const subject = s.subject ? String(s.subject) : null;
    const key = `${s.day} ${subject}`;
    const total = totals.get(key) ?? { day: s.day, subject, minutes: 0 };
    total.minutes += s.minutes;
    totals.set(key, total);
  }
  res.json([...totals.values()]);
};

export const createSession = async (req: Request, res: Response) => {
  const data = sessionSchema.parse(req.body);
  const owner = res.locals.user._id;

  const saved = await Session.findOne({ owner, key: data.key });
  if (saved) {
    res.json(saved);
    return;
  }

  // The task may have been deleted while the timer ran. The time still counts.
  const task = data.task ? await Task.findOne({ _id: data.task, owner }) : null;
  if (task) Object.assign(data, { title: task.title, subject: task.subject ? String(task.subject) : null });
  else {
    data.task = null;
    await checkLinks(owner, { subject: data.subject });
  }

  const session = await Session.create({ ...data, owner }).catch((err) => {
    // Two tabs saved the same session at once.
    if (err?.code === 11000) return Session.findOne({ owner, key: data.key }).orFail();
    throw err;
  });
  res.status(201).json(session);
};

export const deleteSession = async (req: Request, res: Response) => {
  const session = await Session.findOne({ _id: req.params.id, owner: res.locals.user._id });
  if (!session) throw new HttpError(404, "That session no longer exists");
  const undo = await keepCopy(res.locals.user._id, "session", session);
  await session.deleteOne();
  res.json({ undo });
};
