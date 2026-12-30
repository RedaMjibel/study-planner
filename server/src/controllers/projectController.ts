import type { Request, Response } from "express";
import Project from "../models/Project";
import Task from "../models/Task";
import { HttpError } from "../utils/httpError";
import { duplicateName } from "../utils/owned";
import { keepCopy } from "../utils/trash";
import { createProjectSchema, updateProjectSchema } from "../validation/planner";

const missing = () => new HttpError(404, "That project no longer exists");

export const getProjects = async (_req: Request, res: Response) => {
  res.json(await Project.find({ owner: res.locals.user._id }).sort({ name: 1 }));
};

export const createProject = async (req: Request, res: Response) => {
  const data = createProjectSchema.parse(req.body);
  const project = await Project.create({ ...data, owner: res.locals.user._id }).catch(duplicateName("project"));
  res.status(201).json(project);
};

export const updateProject = async (req: Request, res: Response) => {
  const data = updateProjectSchema.parse(req.body);
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: res.locals.user._id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  ).catch(duplicateName("project"));
  if (!project) throw missing();
  res.json(project);
};

export const deleteProject = async (req: Request, res: Response) => {
  const owner = res.locals.user._id;
  const project = await Project.findOne({ _id: req.params.id, owner });
  if (!project) throw missing();

  const used = { owner, project: project._id };
  const undo = await keepCopy(owner, "project", project, { links: { tasks: await Task.find(used).select("_id").lean() } });
  await project.deleteOne();
  await Task.updateMany(used, { $set: { project: null } });
  res.json({ undo });
};
