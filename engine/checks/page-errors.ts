import type { Page } from "@playwright/test"

// Collects uncaught script errors from the moment it is called.
export const watchPageErrors = (page: Page): string[] => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  return errors
}
