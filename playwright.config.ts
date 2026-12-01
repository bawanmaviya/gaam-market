import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = "http://127.0.0.1:3105";
const installedChrome =
  process.platform === "win32" &&
  existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe");

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  webServer: {
    command: "node --import tsx scripts/seed.ts && npm run start -- --hostname 127.0.0.1 --port 3105",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      APP_ORIGIN: baseURL,
      MONGODB_URI: "mongodb://127.0.0.1:27018",
      MONGODB_DB: "gaam_market_test",
    },
  },
  timeout: 90_000,
  expect: { timeout: 12_000 },
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (installedChrome ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
