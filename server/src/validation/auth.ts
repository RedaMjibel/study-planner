import { z } from "zod";

const name = z.string("Enter your name").trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer");
const email = z
  .string("Enter your email")
  .trim()
  .toLowerCase()
  .max(254, "Enter a valid email address")
  .pipe(z.email("Enter a valid email address"));

// bcrypt only reads the first 72 bytes, so longer passwords are refused rather than cut short.
const newPassword = z
  .string("Enter a password")
  .min(8, "Use at least 8 characters")
  .refine((value) => Buffer.byteLength(value) <= 72, "Use a shorter password");
const password = z.string("Enter your password").min(1, "Enter your password").max(200, "Enter your password");

export const registerSchema = z.object({ name, email, password: newPassword });
export const loginSchema = z.object({ email, password });
export const updateProfileSchema = z.object({
  name: name.optional(),
  theme: z.enum(["system", "light", "dark"]).optional(),
});
export const changePasswordSchema = z.object({ currentPassword: password, newPassword });
