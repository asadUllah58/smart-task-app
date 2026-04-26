import { defineConfig } from "@playwright/test";

export default defineConfig({
  // Directory where test files live
  testDir: "./auth",

  // Maximum time a single test can run before timing out
  timeout: 30_000,

  // Maximum time expect() assertions can wait for a condition
  expect: { timeout: 5_000 },

  // Retry failed tests once in CI to reduce flakiness
  retries: process.env.CI ? 1 : 0,

  // HTML reporter generates a browsable report after test runs
  reporter: [["html", { outputFolder: "reports", open: "never" }]],

  use: {
    // Base URL for all page.goto() calls — points to frontend Docker service
    baseURL: process.env.BASE_URL || "http://frontend:3000",

    // Capture a screenshot only when a test fails — helps with debugging
    screenshot: "only-on-failure",

    // Record a video only on the first retry — avoids wasting disk on passing tests
    video: "on-first-retry",

    // Save trace on first retry — Playwright Trace Viewer lets you step through actions
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
});
