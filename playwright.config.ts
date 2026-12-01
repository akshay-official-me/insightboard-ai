import { defineConfig, devices } from "@playwright/test";
// WebKit is not listed: it needs system libraries (gtk4, gstreamer) that are not installable on every host.
export default defineConfig({
  testDir: "e2e", workers: 1, timeout: 90_000,
  webServer: { command: "npx --yes serve out -l 4173", url: "http://localhost:4173", reuseExistingServer: true, timeout: 60_000 },
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:4173" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});
