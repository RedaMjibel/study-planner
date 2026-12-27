import express from "express";
import { createProject, deleteProject, getProjects, updateProject } from "../controllers/projectController";

const router = express.Router();

router.get("/", getProjects);
router.post("/", createProject);
router.put("/:id", updateProject);
router.delete("/:id", deleteProject);

export default router;
