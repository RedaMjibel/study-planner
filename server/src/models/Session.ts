import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

/** Study time that actually happened. */
const SessionSchema = new mongoose.Schema({
  owner: { type: ObjectId, ref: "User", required: true },
  key: { type: String, required: true },
  title: { type: String, trim: true, default: "" },
  day: { type: String, required: true },
  startedAt: { type: Date, required: true },
  minutes: { type: Number, required: true },
  task: { type: ObjectId, ref: "Task", default: null },
  subject: { type: ObjectId, ref: "Subject", default: null },
});

// Holds all that the totals need, so they are added up without opening the sessions.
SessionSchema.index({ owner: 1, day: 1, subject: 1, minutes: 1 });
SessionSchema.index({ owner: 1, key: 1 }, { unique: true });

export default mongoose.model("Session", SessionSchema);
