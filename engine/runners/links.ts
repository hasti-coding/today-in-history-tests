import { collectLinks, findBrokenLinks } from "../checks/links"
import { expect, test } from "../fixtures"
import type { LinkCase } from "../schema"

// One row of links.yaml -> one test: gather the same-site links in the listed regions
// and make sure none of them answers with a 4xx or 5xx.
export const registerLinkTests = (cases: LinkCase[]): void => {
  for (const c of cases) {
    test(c.name, { tag: c.tags }, async ({ page, request }) => {
      await page.goto(c.route, { waitUntil: "domcontentloaded" })
      const urls = await collectLinks(page, c.within, c.match)

      expect(urls.length, `links found: ${urls.join(", ")}`).toBeGreaterThanOrEqual(c.min)
      expect(urls.length, "links found, capped to keep the row small").toBeLessThanOrEqual(c.max)
      expect(await findBrokenLinks(request, urls), "links answering 4xx/5xx").toEqual([])
    })
  }
}
