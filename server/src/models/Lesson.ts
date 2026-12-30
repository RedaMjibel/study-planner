import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

/** A class that repeats on the same days and time every week, or every two weeks. */
const LessonSchema = new mongoose.Schema({
  owner: { type: ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  subject: { type: ObjectId, ref: "Subject", default: null },
  place: { type: String, trim: true, default: "" },
  teacher: { type: String, trim: true, default: "" },
  // 1 is Monday and 7 is Sunday.
  weekdays: { type: [Number], required: true },
  // Minutes after midnight.
  start: { type: Number, required: true },
  minutes: { type: Number, required: true },
  // Every two weeks counts from the week of the first day.
  everyWeeks: { type: Number, enum: [1, 2], default: 1 },
  from: { type: String, required: true },
  until: { type: String, default: null },
  // Days it doesn't take place, such as a holiday.
  skipped: { type: [String], default: [] },
});

LessonSchema.index({ owner: 1, start: 1 });

export default mongoose.model("Lesson", LessonSchema);
