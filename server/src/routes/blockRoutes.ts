import express from "express";
import { createBlock, deleteBlock, getBlocks, updateBlock } from "../controllers/blockController";

const router = express.Router();

router.get("/", getBlocks);
router.post("/", createBlock);
router.put("/:id", updateBlock);
router.delete("/:id", deleteBlock);

export default router;
