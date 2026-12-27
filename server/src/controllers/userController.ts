import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import User, { publicUser } from "../models/User";
import { HttpError } from "../utils/httpError";
import { startSession } from "../utils/session";
import { changePasswordSchema, updateProfileSchema } from "../validation/auth";
import { HASH_ROUNDS } from "./authController";

export const updateProfile = async (req: Request, res: Response) => {
  const user = res.locals.user;
  user.set(updateProfileSchema.parse(req.body));
  await user.save();
  res.json(publicUser(user));
};

export const changePassword = async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

  const user = await User.findById(res.locals.user._id).select("+passwordHash").orFail();
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    const message = "Your current password isn't right";
    throw new HttpError(400, message, { currentPassword: message });
  }

  user.passwordHash = await bcrypt.hash(newPassword, HASH_ROUNDS);
  user.sessionVersion += 1;
  await user.save();

  // Other devices are signed out; this one gets a new session.
  startSession(res, user.id, user.sessionVersion);
  res.status(204).end();
};
