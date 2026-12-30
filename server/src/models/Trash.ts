import mongoose from "mongoose";

const { ObjectId, Mixed } = mongoose.Schema.Types;

export const TRASH_KINDS = ["task", "subject", "project", "block", "note", "session", "class", "exam"] as const;

/** What was deleted, kept for a day so it can be undone. MongoDB removes it after that. */
const TrashSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: "User", required: true },
    kind: { type: String, enum: TRASH_KINDS, required: true },
    item: { type: Mixed, required: true },
    // A task's time in the calendar, which is deleted with it.
    blocks: { type: [Mixed], default: [] },
    // What pointed to the item, so it can be linked again.
    links: {
      tasks: [ObjectId],
      blocks: [ObjectId],
      sessions: [ObjectId],
      notes: [ObjectId],
      lessons: [ObjectId],
      exams: [ObjectId],
    },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 },
  },
  { minimize: false }
);

export default mongoose.model("Trash", TrashSchema);
