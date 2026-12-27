import app from "./app";
import { connectDB } from "./config/db";
import { env } from "./config/env";

const start = async () => {
  try {
    await connectDB(env.MONGO_URI);
  } catch (err) {
    console.error("Could not connect to MongoDB. Is the MongoDB service running?");
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  app.listen(env.PORT, (err?: Error) => {
    if (err) {
      console.error(`Could not start on port ${env.PORT}: ${err.message}`);
      process.exit(1);
    }
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
};

void start();
