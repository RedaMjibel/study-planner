import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

/** Time set aside in the calendar, for a task or for anything else. */
const BlockSchema = new mongoose.Schema({
  owner: { type: ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  day: { type: String, required: true },
  // Minutes after midnight.
  start: { type: Number, required: true },
  minutes: { type: Number, required: true },
  task: { type: ObjectId, ref: "Task", default: null },
  subject: { type: ObjectId, ref: "Subject", default: null },
});

BlockSchema.index({ owner: 1, day: 1, start: 1 });

export default mongoose.model("Block", BlockSchema);
