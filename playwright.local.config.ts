import { defineConfig } from "@playwright/test";

// Config de secours pour lancer la suite e2e localement (bunx playwright test -c playwright.local.config.ts)
export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  use: { baseURL: "http://localhost:8080", viewport: { width: 390, height: 844 } },
  reporter: [["list"]],
});
