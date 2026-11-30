import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["iPhone 15"],
    browserName: "chromium",
  },
  webServer: {
    command: `npx next dev --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    env: {
      APP_PASSCODE: "e2e-passcode",
      SESSION_SECRET: "e2e-session-secret-that-is-long-enough-123",
      CTA_BUS_KEY: "",
      CTA_TRAIN_KEY: "",
    },
  },
});
