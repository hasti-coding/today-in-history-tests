import { expectHeadingOne, expectHeadings } from "../checks/headings"
import { expectLandmarks } from "../checks/landmarks"
import { expectLinks } from "../checks/links"
import { watchPageErrors } from "../checks/page-errors"
import { expectVisible } from "../checks/targets"
import { expect, test } from "../fixtures"
import type { PageCase } from "../schema"

// One row of pages.yaml -> one test: open the route and check its structure.
export const registerPageTests = (cases: PageCase[]): void => {
  for (const c of cases) {
    test(c.name, { tag: c.tags }, async ({ page }) => {
      const pageErrors = watchPageErrors(page)
      const response = await page.goto(c.route, { waitUntil: "domcontentloaded" })

      expect(response?.status(), `status of ${c.route}`).toBe(c.status)
      await expect(page).toHaveTitle(new RegExp(c.title))
      await expectLandmarks(page, c.landmarks)
      await expectHeadingOne(page, c.h1)
      await expectHeadings(page, c.headings)
      await expectLinks(page, c.links)
      await expectVisible(page, c.controls)
      expect(pageErrors, "uncaught script errors").toEqual([])
    })
  }
}
