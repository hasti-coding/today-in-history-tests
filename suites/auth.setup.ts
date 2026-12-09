import { mkdirSync } from "node:fs"
import path from "node:path"
import { expect, test as setup } from "@playwright/test"
import { authFile, env } from "../engine/env"
import { dropAnalytics } from "../engine/fixtures"

setup.skip(env.credentials === undefined, "E2E_EMAIL and E2E_PASSWORD are not set")

// Signs in once through the public login form and keeps the session for the signed-in suite.
setup("sign in and keep the session", async ({ page }) => {
  const credentials = env.credentials
  if (credentials === undefined) return

  await dropAnalytics(page.context())
  await page.goto("/login")

  const form = page.getByRole("main")
  await form.getByRole("textbox", { name: "Email" }).fill(credentials.email)
  await form.getByRole("textbox", { name: "Password" }).fill(credentials.password)
  await form.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page, "the login page is left once signed in").not.toHaveURL(/\/login/)

  const session = await page.request.get(`${env.apiBaseUrl}/api/auth/get-session`)
  expect(await session.json(), "session after signing in").toHaveProperty("user")

  mkdirSync(path.dirname(authFile), { recursive: true })
  await page.context().storageState({ path: authFile })
})
