import { expect, type Page } from "@playwright/test"
import { describeTarget, locate } from "../locate"
import type { Step } from "../schema"
import { expectHidden, expectVisible } from "./targets"

export const describeStep = (step: Step): string => {
  if (step.click) return `click ${describeTarget(step.click)}`
  if (step.press) return `press ${step.press}`
  if (step.expectVisible) return `see ${describeTarget(step.expectVisible)}`
  if (step.expectHidden) return `no ${describeTarget(step.expectHidden)}`
  if (step.expectInViewport) return `on screen: ${describeTarget(step.expectInViewport)}`
  if (step.expectFocused) return `focus on ${describeTarget(step.expectFocused)}`
  return "empty step"
}

export const runStep = async (page: Page, step: Step): Promise<void> => {
  if (step.click) await locate(page, step.click).click()
  if (step.press) await page.keyboard.press(step.press)
  if (step.expectVisible) await expectVisible(page, [step.expectVisible])
  if (step.expectHidden) await expectHidden(page, [step.expectHidden])
  if (step.expectInViewport) await expect(locate(page, step.expectInViewport)).toBeInViewport()
  if (step.expectFocused) await expect(locate(page, step.expectFocused)).toBeFocused()
}
