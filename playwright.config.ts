import { defineConfig, devices } from "@playwright/test"
import { authFile, env } from "./engine/env"
import { timeouts } from "./engine/timeouts"

const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }

export default defineConfig({
  testDir: "./suites",
  testMatch: "**/*.test.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // The suite runs against a live site: keep the load low.
  workers: 3,
  // one retry: responses from the live site stall now and then
  retries: 1,
  timeout: timeouts.test,
  expect: { timeout: timeouts.expect },
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: env.baseUrl,
    locale: "en-US",
    timezoneId: "UTC",
    actionTimeout: timeouts.action,
    navigationTimeout: timeouts.navigation,
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  projects: [
    {
      name: "desktop-chromium",
      use: desktop,
      grepInvert: /@phone-only|@auth/
    },
    {
      name: "phone",
      use: devices["Pixel 7"],
      grep: /@phone/,
      grepInvert: /@auth/
    },
    {
      name: "auth-setup",
      testMatch: "**/auth.setup.ts",
      use: desktop
    },
    {
      name: "signed-in",
      dependencies: ["auth-setup"],
      grep: /@auth/,
      use: { ...desktop, storageState: env.credentials ? authFile : undefined }
    }
  ]
})
