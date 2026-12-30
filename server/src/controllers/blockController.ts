import type { Request, Response } from "express";
import Block from "../models/Block";
import { HttpError } from "../utils/httpError";
import { checkLinks } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { rangeQuery } from "../validation/common";
import { blockSchema } from "../validation/planner";

const missing = () => new HttpError(404, "That calendar entry no longer exists");

export const getBlocks = async (req: Request, res: Response) => {
  const { from, to } = rangeQuery.parse(req.query);
  res.json(await Block.find({ owner: res.locals.user._id, day: { $gte: from, $lte: to } }).sort({ day: 1, start: 1 }));
};

export const createBlock = async (req: Request, res: Response) => {
  const data = blockSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  res.status(201).json(await Block.create({ ...data, owner: res.locals.user._id }));
};

export const updateBlock = async (req: Request, res: Response) => {
  const data = blockSchema.parse(req.body);
  await checkLinks(res.locals.user._id, data);
  const block = await Block.findOneAndUpdate(
    { _id: req.params.id, owner: res.locals.user._id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  );
  if (!block) throw missing();
  res.json(block);
};

export const deleteBlock = async (req: Request, res: Response) => {
  const block = await Block.findOne({ _id: req.params.id, owner: res.locals.user._id });
  if (!block) throw missing();
  const undo = await keepCopy(res.locals.user._id, "block", block);
  await block.deleteOne();
  res.json({ undo });
};
