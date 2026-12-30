import express from "express";
import { createExam, deleteExam, getExams, updateExam } from "../controllers/examController";

const router = express.Router();

router.get("/", getExams);
router.post("/", createExam);
router.put("/:id", updateExam);
router.delete("/:id", deleteExam);

export default router;
