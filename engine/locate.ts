import type { Locator, Page } from "@playwright/test"
import type { Region, RegionName, Target } from "./schema"

const namedRegions: Record<RegionName, (page: Page) => Locator> = {
  header: (page) => page.getByRole("banner"),
  "main-nav": (page) => page.getByRole("navigation", { name: "Main navigation" }),
  breadcrumb: (page) => page.getByRole("navigation", { name: "Breadcrumb" }),
  main: (page) => page.getByRole("main").first(),
  footer: (page) => page.getByRole("contentinfo"),
  search: (page) => page.getByRole("search")
}

export const landmark = (page: Page, name: RegionName): Locator => namedRegions[name](page)

export const regionOf = (page: Page, region?: Region): Page | Locator => {
  if (region === undefined) return page
  if (typeof region === "string") return landmark(page, region)
  return page.getByRole(region.role, { name: region.name, exact: true })
}

export const locate = (page: Page, target: Target): Locator => {
  const scope = regionOf(page, target.within)
  const byRole = scope.getByRole(target.role, {
    name: target.name,
    exact: target.exact,
    level: target.level
  })
  return target.href === undefined ? byRole : byRole.and(scope.locator(`[href="${target.href}"]`))
}

export const describeTarget = (target: Target): string => {
  const named = target.name === undefined ? target.role : `${target.role} "${target.name}"`
  const linked = target.href === undefined ? named : `${named} -> ${target.href}`
  if (target.within === undefined) return linked
  const where = typeof target.within === "string" ? target.within : `"${target.within.name}"`
  return `${linked} in ${where}`
}
