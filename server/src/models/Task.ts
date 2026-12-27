import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },

  title: { type: String, required: true, trim: true },
  description: String,

  status: {
    type: String,
    enum: ["todo", "in-progress", "done"],
    default: "todo",
  },

  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium",
  },

  tags: [String],

  dueDate: Date,

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("Task", TaskSchema);