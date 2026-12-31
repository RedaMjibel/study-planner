import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import Task from "../models/Task";
import User, { publicUser } from "../models/User";
import { HttpError } from "../utils/httpError";
import { endSession, startSession } from "../utils/session";
import { loginSchema, registerSchema } from "../validation/auth";

export const HASH_ROUNDS = 12;
const EMAIL_TAKEN = { email: "An account with this email already exists" };

// Compared against when the email is unknown, so both cases take the same time.
const unusedHash = bcrypt.hashSync("no-account-uses-this", HASH_ROUNDS);

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = registerSchema.parse(req.body);

  if (await User.exists({ email })) throw new HttpError(409, EMAIL_TAKEN.email, EMAIL_TAKEN);

  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  const user = await User.create({ name, email, passwordHash, showTour: true }).catch((err) => {
    // Two sign-ups with the same email at the same moment.
    if (err?.code === 11000) throw new HttpError(409, EMAIL_TAKEN.email, EMAIL_TAKEN);
    throw err;
  });

  // Tasks made before accounts existed go to the first person who registers.
  if ((await User.countDocuments()) === 1) {
    await Task.updateMany({ owner: { $exists: false } }, { $set: { owner: user._id } });
  }

  startSession(res, user.id, user.sessionVersion);
  res.status(201).json(publicUser(user));
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email }).select("+passwordHash");
  const matches = await bcrypt.compare(password, user?.passwordHash ?? unusedHash);
  if (!user || !matches) throw new HttpError(401, "That email and password don't match");

  startSession(res, user.id, user.sessionVersion);
  res.json(publicUser(user));
};

export const logout = (_req: Request, res: Response) => {
  endSession(res);
  res.status(204).end();
};

export const me = (_req: Request, res: Response) => {
  res.json(publicUser(res.locals.user));
};
