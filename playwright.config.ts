import { defineConfig } from "@playwright/test";

// End-to-end tests (tests/e2e). Run against a running app:
//   npm run build && npm start          (or npm run dev)
//   E2E_PASSWORD=<demo password> npm run e2e
// They sign in as the demo accounts and check results in the database with the server key from
// .env.local. Only synthetic UAT-TEST records are created, and they are deleted afterwards.
// Not part of CI yet: CI has no database (see .github/workflows/ci.yml).
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // one shared database: run in order
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // The PC has Microsoft Edge; elsewhere Playwright's own Chromium (npx playwright install chromium).
    channel: process.env.E2E_CHANNEL ?? (process.platform === "win32" ? "msedge" : undefined),
    trace: "off",
    screenshot: "only-on-failure",
  },
});
