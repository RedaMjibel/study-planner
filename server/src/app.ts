import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { requireAuth } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/errors";
import authRoutes from "./routes/authRoutes";
import blockRoutes from "./routes/blockRoutes";
import examRoutes from "./routes/examRoutes";
import lessonRoutes from "./routes/lessonRoutes";
import noteRoutes from "./routes/noteRoutes";
import projectRoutes from "./routes/projectRoutes";
import sessionRoutes from "./routes/sessionRoutes";
import subjectRoutes from "./routes/subjectRoutes";
import taskRoutes from "./routes/taskRoutes";
import trashRoutes from "./routes/trashRoutes";
import userRoutes from "./routes/userRoutes";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/auth", authRoutes);
app.use("/api/users", requireAuth, userRoutes);
app.use("/api/tasks", requireAuth, taskRoutes);
app.use("/api/subjects", requireAuth, subjectRoutes);
app.use("/api/projects", requireAuth, projectRoutes);
app.use("/api/blocks", requireAuth, blockRoutes);
app.use("/api/sessions", requireAuth, sessionRoutes);
app.use("/api/notes", requireAuth, noteRoutes);
app.use("/api/classes", requireAuth, lessonRoutes);
app.use("/api/exams", requireAuth, examRoutes);
app.use("/api/trash", requireAuth, trashRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
