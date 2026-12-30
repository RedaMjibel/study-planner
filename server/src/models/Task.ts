import mongoose, { type HydratedDocument, type InferSchemaType } from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const TaskSchema = new mongoose.Schema({
  owner: { type: ObjectId, ref: "User", required: true },

  title: { type: String, required: true, trim: true },
  description: String,
  status: { type: String, enum: ["todo", "in-progress", "done"], default: "todo" },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  tags: [String],
  subject: { type: ObjectId, ref: "Subject", default: null },
  project: { type: ObjectId, ref: "Project", default: null },
  subtasks: [{ title: { type: String, required: true, trim: true }, done: { type: Boolean, default: false } }],

  // Kept as plain text in the user's own time zone: "2027-01-14" and "18:00".
  dueDate: { type: String, default: null },
  dueTime: { type: String, default: null },
  reminder: { type: String, enum: ["none", "on-day", "hour-before", "day-before"], default: "none" },

  repeat: { type: String, enum: ["none", "daily", "weekly", "monthly"], default: "none" },
  // The day a monthly task aims for, so the 31st doesn't become the 28th for good.
  repeatDay: { type: Number, default: null },
  // The next task in a repeating series, created when this one is finished.
  nextTask: { type: ObjectId, ref: "Task", default: null },

  // Position on the board; smaller comes first.
  // Tasks from older versions have no order yet, so they fall back to their age.
  order: {
    type: Number,
    default: function (this: { createdAt?: Date }) {
      return -(this.createdAt?.getTime() ?? Date.now());
    },
  },
  completedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

// Finds one account's tasks, already in board order.
TaskSchema.index({ owner: 1, order: 1 });

export type TaskDocument = HydratedDocument<InferSchemaType<typeof TaskSchema>>;

export default mongoose.model("Task", TaskSchema);
