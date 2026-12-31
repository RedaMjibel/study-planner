import { z } from "zod";
import "./messages";

const name = z.string("Enter your name").trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer");
const email = z
  .string("Enter your email")
  .trim()
  .toLowerCase()
  .max(254, "Enter a valid email address")
  .pipe(z.email("Enter a valid email address"));

// bcrypt only reads the first 72 bytes, so longer passwords are refused rather than cut short.
// A new password needs a letter and a number, or a symbol and a letter, not just one kind of character.
const hasLetter = /\p{L}/u;
const hasOtherCharacter = /[\p{N}\p{S}\p{P}]/u;
const newPassword = z
  .string("Enter a password")
  .min(8, "Use at least 8 characters")
  .refine((value) => Buffer.byteLength(value) <= 72, "Use a shorter password")
  .refine((value) => hasLetter.test(value) && hasOtherCharacter.test(value), "Use letters and at least one number or symbol, not just one kind")
  .refine((value) => value.trim().length > 0, "Use more than spaces");
const password = z.string("Enter your password").min(1, "Enter your password").max(200, "Enter your password");

const minutes = (max: number) =>
  z.number("Use a number of minutes").int("Use whole minutes").min(1, "Use at least 1 minute").max(max, `Use ${max} minutes or fewer`);

export const registerSchema = z.object({ name, email, password: newPassword });
export const loginSchema = z.object({ email, password });
export const updateProfileSchema = z.object({
  name: name.optional(),
  theme: z.enum(["system", "light", "dark"]).optional(),
  focusMinutes: minutes(180).optional(),
  shortBreakMinutes: minutes(60).optional(),
  longBreakMinutes: minutes(120).optional(),
});
export const changePasswordSchema = z.object({ currentPassword: password, newPassword });
