import express from "express";
import { restoreDeleted } from "../controllers/trashController";

const router = express.Router();

router.post("/:id/restore", restoreDeleted);

export default router;
