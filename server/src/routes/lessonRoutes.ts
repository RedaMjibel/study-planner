import express from "express";
import { createLesson, deleteLesson, getLessons, updateLesson } from "../controllers/lessonController";

const router = express.Router();

router.get("/", getLessons);
router.post("/", createLesson);
router.put("/:id", updateLesson);
router.delete("/:id", deleteLesson);

export default router;
