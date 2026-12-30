import { defineConfig, devices } from "@playwright/test";

// Not the ports used by "npm run dev", so both can run at once.
const API_PORT = "5100";
const APP = "http://localhost:5174";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  expect: { timeout: 8000 },
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: APP, trace: "retain-on-failure" },
  projects: [
    { name: "computer", testIgnore: /phone/, use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } } },
    { name: "phone", testMatch: /phone/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "npx tsx tests/browser-server.ts",
      cwd: "../server",
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        NODE_ENV: "test",
        PORT: API_PORT,
        CLIENT_ORIGIN: APP,
        MONGO_URI: "mongodb://127.0.0.1:27017/study-planner-browser-test",
        JWT_SECRET: "only-used-by-the-automated-tests-0123456789",
      },
    },
    // The built app, in a folder of its own.
    {
      command: "npx vite build --outDir node_modules/.browser-test && npx vite preview --outDir node_modules/.browser-test --port 5174 --strictPort",
      url: APP,
      env: { API_PORT },
    },
  ],
});
