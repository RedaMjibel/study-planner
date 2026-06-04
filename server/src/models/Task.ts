import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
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