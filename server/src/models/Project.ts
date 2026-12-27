import mongoose from "mongoose";

const ProjectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  // Groups projects together, such as "Exams" or "Coursework".
  category: { type: String, trim: true, default: "" },
});

ProjectSchema.index({ owner: 1, name: 1 }, { unique: true });

export default mongoose.model("Project", ProjectSchema);
