// The server for the browser tests. client/playwright.config.ts starts it
// with its own port and database, and the database is emptied every time.
import mongoose from "mongoose";
import app from "../src/app";
import { connectDB } from "../src/config/db";
import { env } from "../src/config/env";

const start = async () => {
  await connectDB(env.MONGO_URI);
  if (!mongoose.connection.name.endsWith("-test")) throw new Error("Refusing to run: not a test database");
  await mongoose.connection.dropDatabase();
  for (const model of Object.values(mongoose.models)) await model.init();
  app.listen(env.PORT);
};

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
