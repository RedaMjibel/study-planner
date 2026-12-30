import mongoose from "mongoose";

export const connectDB = async (uri: string) => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB connected");
};

export const databaseReady = () => mongoose.connection.readyState === mongoose.ConnectionStates.connected;

/** Indexes from older versions that a newer one covers. They would only slow down saving. */
const replaced = [
  ["Task", "owner_1"],
  ["Note", "owner_1"],
  ["Exam", "owner_1"],
  ["Lesson", "owner_1"],
  ["Block", "owner_1_day_1"],
  ["Session", "owner_1_day_1"],
] as const;
const NOT_THERE = [26, 27];

/** Builds the indexes the models ask for, then removes the ones they replace. */
export const updateIndexes = async () => {
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
  for (const [model, index] of replaced) {
    await mongoose
      .model(model)
      .collection.dropIndex(index)
      .catch((err) => {
        if (!NOT_THERE.includes(err?.code)) throw err;
      });
  }
};
