import {
  expectCompactNavigation,
  expectNoHorizontalScroll,
  expectWideNavigation
} from "../checks/layout"
import { expect, test } from "../fixtures"
import type { ViewportCase } from "../schema"

// One row of viewports.yaml -> one test. A row with its own viewport resizes the desktop
// browser; a row tagged @phone-only runs on the emulated phone instead.
export const registerViewportTests = (cases: ViewportCase[]): void => {
  // pictures take part in the layout, so these rows download them
  test.use({ loadImages: true })

  for (const c of cases) {
    test.describe(() => {
      if (c.viewport !== undefined) test.use({ viewport: c.viewport })

      test(c.name, { tag: c.tags }, async ({ page }) => {
        await page.goto(c.route, { waitUntil: "domcontentloaded" })
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
        await expectNoHorizontalScroll(page)
        if (c.layout === "compact") await expectCompactNavigation(page, c.nav)
        else await expectWideNavigation(page, c.nav)
      })
    })
  }
}
