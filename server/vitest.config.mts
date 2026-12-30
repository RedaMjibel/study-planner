import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test files share one database, so they take turns.
    fileParallelism: false,
    // Creating accounts is slow on purpose, because passwords are hashed.
    testTimeout: 20000,
    hookTimeout: 20000,
    include: ["tests/**/*.test.ts"],
    coverage: {
      include: ["src/**/*.ts"],
      // Only starts the app. The browser tests and "npm run dev" run it for real.
      exclude: ["src/server.ts"],
      reporter: ["text-summary", "text", "html"],
      thresholds: { statements: 90, branches: 80, functions: 90, lines: 90 },
    },
    env: {
      NODE_ENV: "test",
      MONGO_URI: process.env.TEST_MONGO_URI ?? "mongodb://127.0.0.1:27017/study-planner-test",
      JWT_SECRET: "only-used-by-the-automated-tests-0123456789",
    },
  },
});
