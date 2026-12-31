import mongoose, { type HydratedDocument, type InferSchemaType } from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Left out of queries unless a controller asks for it.
    passwordHash: { type: String, required: true, select: false },
    sessionVersion: { type: Number, required: true, default: 0 },
    theme: { type: String, enum: ["system", "light", "dark"], required: true, default: "system" },
    focusMinutes: { type: Number, required: true, default: 25 },
    shortBreakMinutes: { type: Number, required: true, default: 5 },
    longBreakMinutes: { type: Number, required: true, default: 15 },
    // Signing up turns it on, so accounts from before the tour existed aren't interrupted.
    showTour: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

export type UserDocument = HydratedDocument<InferSchemaType<typeof UserSchema>>;

export const publicUser = (user: UserDocument) => ({
  id: user.id as string,
  name: user.name,
  email: user.email,
  theme: user.theme,
  focusMinutes: user.focusMinutes,
  shortBreakMinutes: user.shortBreakMinutes,
  longBreakMinutes: user.longBreakMinutes,
  showTour: user.showTour,
});

export default mongoose.model("User", UserSchema);
