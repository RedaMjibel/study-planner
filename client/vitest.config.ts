import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Dates follow the clock of whoever uses the app. Clocks change here, which is where mistakes hide.
    env: { TZ: process.env.TEST_TZ ?? "America/New_York" },
  },
});
