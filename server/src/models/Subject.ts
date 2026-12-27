import mongoose from "mongoose";

export const SUBJECT_COLORS = ["blue", "orange", "green", "pink", "violet", "teal", "yellow", "gray"] as const;

const SubjectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  color: { type: String, enum: SUBJECT_COLORS, required: true, default: "blue" },
  weeklyGoalMinutes: { type: Number, required: true, default: 0 },
});

SubjectSchema.index({ owner: 1, name: 1 }, { unique: true });

export default mongoose.model("Subject", SubjectSchema);
