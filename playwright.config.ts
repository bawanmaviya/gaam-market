import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseURL).hostname)) {
  throw new Error(
    "The foundation suite creates demonstration records and requires a local server.",
  );
}

const installedChrome =
  process.platform === "win32" &&
  existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe");

export default defineConfig({
  testDir: "./tests",
  workers: 1,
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
