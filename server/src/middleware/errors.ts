import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { HttpError } from "../utils/httpError";

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, "Not found"));
};

const { MongoNetworkError, MongoNotConnectedError, MongoServerSelectionError, MongoTopologyClosedError } = mongoose.mongo;
const databaseAway = [MongoNetworkError, MongoNotConnectedError, MongoServerSelectionError, MongoTopologyClosedError, mongoose.Error.MongooseServerSelectionError];

const CHECK_FIELDS = "Please check the highlighted fields";

/** Turns anything that was thrown into an answer. What isn't recognized is a mistake in the server. */
const toHttpError = (err: any): HttpError => {
  if (err instanceof HttpError) return err;

  if (err instanceof ZodError) {
    // An issue without a path is about the whole request, not one field.
    if (err.issues.some((issue) => issue.path.length === 0)) return new HttpError(400, "Send the details as a JSON object");
    const fields: Record<string, string> = {};
    for (const issue of err.issues) fields[issue.path.join(".")] ??= issue.message;
    return new HttpError(400, CHECK_FIELDS, fields);
  }

  // An id that can't exist.
  if (err instanceof mongoose.Error.CastError) return new HttpError(404, "Not found");
  // Deleted or changed by another tab while this request was busy.
  if (err instanceof mongoose.Error.DocumentNotFoundError) return new HttpError(404, "That no longer exists");
  if (err instanceof mongoose.Error.VersionError) return new HttpError(409, "This was changed somewhere else. Refresh the page and try again.");
  if (err?.code === 11000) return new HttpError(409, "That already exists");
  if (databaseAway.some((kind) => err instanceof kind)) return new HttpError(503, "The database isn't available right now. Please try again in a moment.");

  // Errors from express.json().
  if (err?.type === "entity.too.large") return new HttpError(413, "That is too large to save");
  if (err?.type === "entity.parse.failed") return new HttpError(400, "The request isn't valid JSON");
  if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) return new HttpError(err.status, "The request could not be read");

  return new HttpError(500, "Something went wrong on the server");
};

/** Every error leaves the API as { message, fields?, requestId? }. */
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const { status, message, fields } = toHttpError(err);
  if (status < 500) {
    res.status(status).json({ message, fields });
    return;
  }

  // The address and the error only: what someone typed doesn't belong in a log.
  const { requestId } = res.locals;
  console.error(`${new Date().toISOString()} ${status} ${req.method} ${req.baseUrl}${req.path} ${requestId}`);
  if (status === 500) console.error(err);
  res.status(status).json({ message, requestId });
};
