import type { RequestHandler } from "express";
import User, { type UserDocument } from "../models/User";
import { HttpError } from "../utils/httpError";
import { readSession, SESSION_COOKIE } from "../utils/session";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      user: UserDocument;
      requestId: string;
    }
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const session = readSession(req.cookies?.[SESSION_COOKIE]);
  const user = session && (await User.findById(session.sub));

  // sessionVersion goes up when the password changes, which ends older sessions.
  if (!user || user.sessionVersion !== session.version) {
    throw new HttpError(401, "Please sign in to continue");
  }

  res.locals.user = user;
  next();
};
