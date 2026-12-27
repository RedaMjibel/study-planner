import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { env, isProduction } from "../config/env";

export const SESSION_COOKIE = "study_planner_session";
const WEEK_SECONDS = 7 * 24 * 60 * 60;

type SessionPayload = { sub: string; version: number };

// httpOnly keeps the token out of reach of scripts on the page.
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/",
};

export const startSession = (res: Response, userId: string, version: number) => {
  const token = jwt.sign({ version }, env.JWT_SECRET, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: WEEK_SECONDS,
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: WEEK_SECONDS * 1000 });
};

export const endSession = (res: Response) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
};

export const readSession = (token: unknown): SessionPayload | null => {
  if (typeof token !== "string") return null;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || !payload.sub || typeof payload.version !== "number") return null;
    return { sub: payload.sub, version: payload.version };
  } catch {
    return null;
  }
};
