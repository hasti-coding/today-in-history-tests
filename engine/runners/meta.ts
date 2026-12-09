import { expectMeta } from "../checks/meta"
import { expect, test } from "../fixtures"
import type { MetaCase } from "../schema"

// One row of meta.yaml -> one test. The page is read the way a crawler reads it: scripts
// off and only the HTML document fetched, so the tags must be in the server response.
export const registerMetaTests = (cases: MetaCase[]): void => {
  test.describe(() => {
    test.use({ javaScriptEnabled: false })

    for (const c of cases) {
      test(c.name, { tag: c.tags }, async ({ page }, testInfo) => {
        await page.route("**/*", (route) =>
          route.request().resourceType() === "document" ? route.fallback() : route.abort()
        )
        const response = await page.goto(c.route, { waitUntil: "domcontentloaded" })
        expect(response?.status(), `status of ${c.route}`).toBe(200)

        const canonicals = await expectMeta(page, c)
        if (canonicals.length > 1) {
          testInfo.annotations.push({
            type: "site issue",
            description: `${c.route} has ${canonicals.length} canonical links: ${canonicals.join(", ")}`
          })
        }
      })
    }
  })
}
