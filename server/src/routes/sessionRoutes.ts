import express from "express";
import { createSession, deleteSession, getSessions, getSummary } from "../controllers/sessionController";

const router = express.Router();

router.get("/", getSessions);
router.get("/summary", getSummary);
router.post("/", createSession);
router.delete("/:id", deleteSession);

export default router;
