import type { Types } from "mongoose";
import Project from "../models/Project";
import Subject from "../models/Subject";
import Task from "../models/Task";
import { HttpError } from "./httpError";

type Links = { subject?: string | null; project?: string | null; task?: string | null };

/** Stops anyone linking to a subject, project or task that isn't theirs. */
export const checkLinks = async (owner: Types.ObjectId, links: Links) => {
  const checks = [
    ["subject", links.subject && Subject.exists({ _id: links.subject, owner })],
    ["project", links.project && Project.exists({ _id: links.project, owner })],
    ["task", links.task && Task.exists({ _id: links.task, owner })],
  ] as const;

  for (const [field, found] of checks) {
    if (found && !(await found)) {
      const message = `That ${field} no longer exists`;
      throw new HttpError(400, message, { [field]: message });
    }
  }
};

export const duplicateName = (kind: string) => (err: { code?: number }) => {
  if (err?.code === 11000) {
    const message = `You already have a ${kind} with this name`;
    throw new HttpError(409, message, { name: message });
  }
  throw err;
};
