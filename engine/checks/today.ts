import { expect, type Page } from "@playwright/test"
import type { Surface } from "../schema"
import { renderAll, renderLinkGroups, renderLinks, type TemplateVars } from "../template"
import { expectHeadings } from "./headings"
import { expectLinkGroups, expectLinks } from "./links"

// Everything a surface says about "today" must be about the day described by `vars`.
export const expectSurfaceShowsDay = async (
  page: Page,
  surface: Surface,
  vars: TemplateVars
): Promise<void> => {
  for (const text of renderAll(surface.text, vars)) {
    await expect(page.getByText(text, { exact: true }).first(), `text "${text}"`).toBeVisible()
  }
  await expectHeadings(page, renderAll(surface.headings, vars))
  await expectLinks(page, renderLinks(surface.links, vars))
  await expectLinkGroups(page, renderLinkGroups(surface.linkGroups, vars))
}
