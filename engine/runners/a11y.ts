import { blockingViolations, resolvedKnown, scanAccessibility } from "../checks/a11y"
import { expect, test } from "../fixtures"
import type { A11yCase } from "../schema"

// One row of a11y.yaml -> one test: run axe on the route, attach the full result to the
// report and fail on violations at the row's impact levels that are not on its known list.
export const registerA11yTests = (cases: A11yCase[]): void => {
  // axe judges the page as a visitor gets it, pictures included
  test.use({ loadImages: true })

  for (const c of cases) {
    test(c.name, { tag: c.tags }, async ({ page }, testInfo) => {
      await page.goto(c.route, { waitUntil: "domcontentloaded" })
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()

      const results = await scanAccessibility(page)
      await testInfo.attach("axe-results.json", {
        body: JSON.stringify(results, null, 2),
        contentType: "application/json"
      })
      for (const id of resolvedKnown(results, c)) {
        testInfo.annotations.push({
          type: "known violation not seen",
          description: `${id} no longer fails on ${c.route}; consider removing it from the row`
        })
      }

      expect(blockingViolations(results, c), `axe violations on ${c.route}`).toEqual([])
    })
  }
}
