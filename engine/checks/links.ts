import { type APIRequestContext, expect, type Page } from "@playwright/test"
import { landmark, regionOf } from "../locate"
import type { LinkExpectation, LinkGroup, Region } from "../schema"

export const expectLinks = async (page: Page, links: LinkExpectation[]): Promise<void> => {
  for (const link of links) {
    const scope = regionOf(page, link.within)
    if (link.name === undefined) {
      const byHref = scope.locator(`a[href="${link.href}"]`).first()
      await expect(byHref, `link to ${link.href}`).toBeVisible()
    } else {
      const byName = scope.getByRole("link", { name: link.name, exact: true }).first()
      await expect(byName, `link "${link.name}"`).toHaveAttribute("href", link.href)
    }
  }
}

export const expectLinkGroups = async (page: Page, groups: LinkGroup[]): Promise<void> => {
  for (const group of groups) {
    const scope =
      group.underHeading === undefined
        ? landmark(page, "main")
        : page.locator("section").filter({
            has: page.getByRole("heading", { name: group.underHeading, exact: true })
          })
    const links = scope.locator(`a[href^="${group.hrefPrefix}"]`)
    await expect
      .poll(() => links.count(), { message: `links starting with ${group.hrefPrefix}` })
      .toBeGreaterThanOrEqual(group.min)
  }
}

// Same-site link targets inside the given regions, without fragments, each listed once.
export const collectLinks = async (
  page: Page,
  within: Region[],
  match?: string
): Promise<string[]> => {
  const origin = new URL(page.url()).origin
  const wanted = match === undefined ? undefined : new RegExp(match)
  const found = new Set<string>()
  for (const region of within) {
    const hrefs = await regionOf(page, region)
      .locator("a[href]")
      .evaluateAll((anchors) => anchors.map((anchor) => (anchor as HTMLAnchorElement).href))
    for (const href of hrefs) {
      const url = new URL(href)
      if (url.origin !== origin) continue
      if (wanted !== undefined && !wanted.test(url.pathname)) continue
      url.hash = ""
      found.add(url.href)
    }
  }
  return [...found].sort()
}

export type BrokenLink = { url: string; status: number }

// HEAD requests, one at a time: enough to see a 4xx/5xx without downloading the pages.
export const findBrokenLinks = async (
  request: APIRequestContext,
  urls: string[]
): Promise<BrokenLink[]> => {
  const broken: BrokenLink[] = []
  for (const url of urls) {
    const head = await request.head(url)
    const headUnsupported = head.status() === 405 || head.status() === 501
    const response = headUnsupported ? await request.get(url) : head
    if (response.status() >= 400) broken.push({ url, status: response.status() })
  }
  return broken
}
