import mongoose from "mongoose";

export const connectDB = async (uri: string) => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB connected");
};
