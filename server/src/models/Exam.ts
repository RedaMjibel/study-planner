import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

export const TOPIC_LEVELS = ["to-learn", "learning", "known"] as const;

const ExamSchema = new mongoose.Schema({
  owner: { type: ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  subject: { type: ObjectId, ref: "Subject", default: null },
  // Plain text in the user's own time zone, like a task's due date.
  day: { type: String, required: true },
  time: { type: String, default: null },
  place: { type: String, trim: true, default: "" },
  // The chapters to study for it.
  topics: [{ title: { type: String, required: true, trim: true }, level: { type: String, enum: TOPIC_LEVELS, default: "to-learn" } }],
});

ExamSchema.index({ owner: 1, day: 1, time: 1 });

export default mongoose.model("Exam", ExamSchema);
