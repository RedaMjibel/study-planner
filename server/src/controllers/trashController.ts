import type { Request, Response } from "express";
import { undoDelete } from "../utils/trash";

export const restoreDeleted = async (req: Request, res: Response) => {
  await undoDelete(res.locals.user._id, String(req.params.id));
  res.status(204).end();
};
