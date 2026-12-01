import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["iPhone 15"],
    browserName: "chromium",
    trace: "on-first-retry",
  },
  webServer: {
    command: `npx next dev --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      APP_PASSCODE: "e2e-passcode",
      SESSION_SECRET: "e2e-session-secret-that-is-long-enough-123",
      CTA_BUS_KEY: "",
      CTA_TRAIN_KEY: "",
    },
  },
});
