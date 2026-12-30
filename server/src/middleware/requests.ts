import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { databaseReady } from "../config/db";
import { HttpError } from "../utils/httpError";

/** A number for each request, sent back in X-Request-Id and written next to errors in the log. */
export const requestId: RequestHandler = (_req, res, next) => {
  res.locals.requestId = randomUUID();
  res.setHeader("X-Request-Id", res.locals.requestId);
  next();
};

/** Answers at once while the database is away, instead of leaving the app waiting. */
export const requireDatabase: RequestHandler = (_req, _res, next) => {
  next(databaseReady() ? undefined : new HttpError(503, "The database isn't available right now. Please try again in a moment."));
};
