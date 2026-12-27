import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { HttpError } from "../utils/httpError";

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, "Not found"));
};

// Every error leaves the API as { message, fields? }.
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, fields: err.fields });
    return;
  }

  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) fields[issue.path.join(".")] ??= issue.message;
    res.status(400).json({ message: "Please check the highlighted fields", fields });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(404).json({ message: "Not found" });
    return;
  }

  // Errors from express.json(), such as malformed or oversized bodies.
  if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ message: "The request could not be read" });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server" });
};
