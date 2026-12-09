import { daySlug, type MonthDay, parseMonthDay, wallClockDate } from "../calendar"
import { expectHeadingOne, expectHeadings } from "../checks/headings"
import { expectLinkGroups, expectLinks } from "../checks/links"
import { expect, test } from "../fixtures"
import type { DateCatalogue } from "../schema"
import { neighbourVars, render, renderAll, renderLinkGroups, renderLinks } from "../template"

const optionalDay = (value: string | undefined): MonthDay | undefined =>
  value === undefined ? undefined : parseMonthDay(value)

// One row of dates.yaml -> one test. A dated row opens /<month>-<day>/ and checks the
// structure described once under `day`; a `missing` row expects the not-found page.
export const registerDateTests = ({ day, missing, cases }: DateCatalogue): void => {
  for (const c of cases) {
    test(c.name, { tag: c.tags }, async ({ page }) => {
      if (c.missing !== undefined) {
        const response = await page.goto(`/${c.missing}/`, { waitUntil: "domcontentloaded" })
        expect(response?.status(), `status of /${c.missing}/`).toBe(missing.status)
        await expect(page).toHaveTitle(missing.title)
        await expectHeadingOne(page, missing.h1)
        await expectLinks(page, missing.links)
        return
      }

      // "today" is the current UTC date; any real date does, day pages are the same for everyone
      const date =
        c.date === undefined || c.date === "today"
          ? wallClockDate(new Date(), "UTC")
          : parseMonthDay(c.date)
      const vars = neighbourVars(date, optionalDay(c.previous), optionalDay(c.next))

      const response = await page.goto(`/${daySlug(date)}/`, { waitUntil: "domcontentloaded" })
      expect(response?.status(), `status of /${daySlug(date)}/`).toBe(200)
      await expect(page).toHaveTitle(render(day.title, vars))
      await expectHeadingOne(page, render(day.h1, vars))
      await expectHeadings(page, renderAll(day.headings, vars))
      await expectLinks(page, renderLinks(day.links, vars))
      await expectLinkGroups(page, renderLinkGroups(day.linkGroups, vars))
      await expect(page.locator('link[rel="canonical"]').first()).toHaveAttribute(
        "href",
        render(day.canonical, vars)
      )
    })
  }
}
