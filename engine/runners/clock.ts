import type { Page } from "@playwright/test"
import { msUntilLocalMidnight, parseIsoDate, type WallDate, wallClockDate } from "../calendar"
import { expectHeadingOne } from "../checks/headings"
import { expectSurfaceShowsDay } from "../checks/today"
import { expect, test } from "../fixtures"
import type { ClockCatalogue } from "../schema"
import { dayVars, render } from "../template"
import { timeouts } from "../timeouts"

type ClockCase = ClockCatalogue["cases"][number]

const midnightMargin = 20_000

// A real-clock row reads the date here and again inside the page. Started seconds before
// midnight in the row's time zone, the two could disagree, so wait for the new day first.
const waitOutMidnight = async (page: Page, timeZone: string): Promise<void> => {
  const remaining = msUntilLocalMidnight(new Date(), timeZone)
  if (remaining > midnightMargin) return
  test.setTimeout(test.info().timeout + remaining + 1_000)
  await page.waitForTimeout(remaining + 1_000)
}

const localDate = async (page: Page, row: ClockCase): Promise<WallDate> => {
  if (row.now === "real") {
    await waitOutMidnight(page, row.timeZone)
    return wallClockDate(new Date(), row.timeZone)
  }
  if (row.expect === undefined) throw new Error(`"${row.name}" has a fixed clock but no expect`)
  await page.clock.setFixedTime(new Date(row.now))
  return parseIsoDate(row.expect)
}

const withoutTrailingSlash = (path: string): string => path.replace(/\/$/, "")

// One row of clock.yaml -> one test: open a surface as a visitor in the row's time zone,
// with the browser clock pinned to the row's instant, and check which day the site shows.
export const registerClockTests = ({ surfaces, cases }: ClockCatalogue): void => {
  for (const c of cases) {
    const surface = surfaces[c.surface]
    if (surface === undefined) throw new Error(`"${c.name}" uses unknown surface ${c.surface}`)

    test.describe(() => {
      test.use({ timezoneId: c.timeZone })

      test(c.name, { tag: c.tags }, async ({ page }) => {
        const local = await localDate(page, c)
        const vars = { ...dayVars(local), year: local.year }

        const apiCalls = surface.requests.map((suffix) =>
          page.waitForRequest(
            (request) => new URL(request.url()).pathname.endsWith(render(suffix, vars)),
            { timeout: timeouts.navigation }
          )
        )
        await Promise.all([
          page.goto(surface.route, { waitUntil: "domcontentloaded" }),
          ...apiCalls
        ])

        await expectSurfaceShowsDay(page, surface, vars)

        if (c.follow && surface.follow !== undefined) {
          const landing = withoutTrailingSlash(render(surface.follow.path, vars))
          await page
            .getByRole("link", { name: render(surface.follow.link, vars), exact: true })
            .click()
          await expect(page, `landing on ${landing}`).toHaveURL(
            (url) => withoutTrailingSlash(url.pathname) === landing,
            { timeout: timeouts.navigation }
          )
          await expectHeadingOne(page, render(surface.follow.h1, vars))
        }
      })
    })
  }
}
