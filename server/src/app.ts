import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Router } from "express";
import helmet from "helmet";
import { databaseReady } from "./config/db";
import { env, isProduction } from "./config/env";
import { requireAuth } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/errors";
import { requestId, requireDatabase } from "./middleware/requests";
import authRoutes from "./routes/authRoutes";
import blockRoutes from "./routes/blockRoutes";
import docsRoutes from "./routes/docsRoutes";
import examRoutes from "./routes/examRoutes";
import lessonRoutes from "./routes/lessonRoutes";
import noteRoutes from "./routes/noteRoutes";
import projectRoutes from "./routes/projectRoutes";
import sessionRoutes from "./routes/sessionRoutes";
import subjectRoutes from "./routes/subjectRoutes";
import taskRoutes from "./routes/taskRoutes";
import trashRoutes from "./routes/trashRoutes";
import userRoutes from "./routes/userRoutes";

/** Everything that needs someone to be signed in. */
export const privateRoutes: Record<string, Router> = {
  "/users": userRoutes,
  "/tasks": taskRoutes,
  "/subjects": subjectRoutes,
  "/projects": projectRoutes,
  "/blocks": blockRoutes,
  "/sessions": sessionRoutes,
  "/notes": noteRoutes,
  "/classes": lessonRoutes,
  "/exams": examRoutes,
  "/trash": trashRoutes,
};

const app = express();

app.use(requestId);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));

app.get("/api/health", (_req, res) => {
  const ready = databaseReady();
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable", database: ready ? "connected" : "disconnected" });
});
// For whoever works on the app, so it isn't part of a published one.
if (!isProduction) app.use("/api/docs", docsRoutes);

app.use(requireDatabase);
// Room for the longest note: 50,000 characters can take three bytes each, plus its links.
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
for (const [path, router] of Object.entries(privateRoutes)) app.use(`/api${path}`, requireAuth, router);

app.use(notFound);
app.use(errorHandler);

export default app;
