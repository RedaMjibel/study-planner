import mongoose from "mongoose";
import app from "./app";
import { connectDB, updateIndexes } from "./config/db";
import { env } from "./config/env";

const start = async () => {
  try {
    await connectDB(env.MONGO_URI);
  } catch (err) {
    console.error("Could not connect to MongoDB. Is the MongoDB service running?");
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  // The app works without them, only slower, so this doesn't stop it.
  await updateIndexes().catch((err) => console.error("Could not update the database indexes:", err instanceof Error ? err.message : err));

  const server = app.listen(env.PORT, (err?: Error) => {
    if (err) {
      console.error(`Could not start on port ${env.PORT}: ${err.message}`);
      process.exit(1);
    }
    console.log(`Server running on http://localhost:${env.PORT}`);
  });

  /** Lets requests that are busy finish, then closes the database. */
  let stopping = false;
  const stop = (code: number) => {
    if (stopping) return;
    stopping = true;
    setTimeout(() => process.exit(code), 5000).unref();
    server.close(() => void mongoose.disconnect().finally(() => process.exit(code)));
  };
  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));

  // An error nothing caught leaves the server in an unknown state, so it stops rather than carries on.
  const crash = (err: unknown) => {
    console.error("The server stopped because of an unexpected error:", err);
    stop(1);
  };
  process.on("uncaughtException", crash);
  process.on("unhandledRejection", crash);
};

void start();
