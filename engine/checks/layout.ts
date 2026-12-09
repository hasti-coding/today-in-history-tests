import { expect, type Page } from "@playwright/test"
import { landmark } from "../locate"

export const expectNoHorizontalScroll = async (page: Page): Promise<void> => {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth - root.clientWidth
  })
  expect(overflow, "pixels of horizontal overflow").toBeLessThanOrEqual(0)
}

// Compact layout: navigation links are tucked behind the menu button.
export const expectCompactNavigation = async (page: Page, nav: string[]): Promise<void> => {
  const header = landmark(page, "header")
  const openMenu = header.getByRole("button", { name: "Open menu" })
  await expect(openMenu).toBeVisible()
  if (nav.length === 0) return

  for (const name of nav) {
    await expect(header.getByRole("link", { name, exact: true })).toHaveCount(0)
  }
  await openMenu.click()
  const closeMenu = header.getByRole("button", { name: "Close menu" })
  await expect(closeMenu).toHaveAttribute("aria-expanded", "true")
  for (const name of nav) {
    await expect(header.getByRole("link", { name, exact: true })).toBeVisible()
  }
}

// Wide layout: navigation links sit in the header and there is no menu button.
export const expectWideNavigation = async (page: Page, nav: string[]): Promise<void> => {
  const mainNav = landmark(page, "main-nav")
  for (const name of nav) {
    await expect(mainNav.getByRole("link", { name, exact: true })).toBeVisible()
  }
  await expect(landmark(page, "header").getByRole("button", { name: "Open menu" })).toHaveCount(0)
}
