import { defineConfig } from "@playwright/test";

process.loadEnvFile(".env.local");

export default defineConfig({
  testDir: "tests",
  // The journeys share one database and one set of controls, so they take turns.
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: "npm run build && npm start -- -p 3100", url: "http://localhost:3100/api/ticket", timeout: 180_000, reuseExistingServer: true },
});
