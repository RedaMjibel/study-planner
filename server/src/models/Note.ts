import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const NoteSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: "" },
    subject: { type: ObjectId, ref: "Subject", default: null },
    resources: [{ title: { type: String, required: true }, url: { type: String, required: true } }],
  },
  { timestamps: true }
);

NoteSchema.index({ owner: 1, updatedAt: -1 });

export default mongoose.model("Note", NoteSchema);
