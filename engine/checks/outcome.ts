import { expect, type Page } from "@playwright/test"
import type { FlowCase } from "../schema"
import { timeouts } from "../timeouts"
import { expectHeadingOne, expectHeadings } from "./headings"
import { expectHidden, expectVisible } from "./targets"

export const expectOutcome = async (page: Page, outcome: FlowCase["expect"]): Promise<void> => {
  const { path, title, h1 } = outcome
  if (path !== undefined) {
    await expect(page, `landing path ${path}`).toHaveURL((url) => url.pathname === path, {
      timeout: timeouts.navigation
    })
  }
  if (title !== undefined) await expect(page).toHaveTitle(new RegExp(title))
  if (h1 !== undefined) await expectHeadingOne(page, h1)
  await expectHeadings(page, outcome.headings)
  await expectVisible(page, outcome.visible)
  await expectHidden(page, outcome.hidden)
}
