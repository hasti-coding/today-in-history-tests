import { expect, type Page } from "@playwright/test"
import { describeTarget, locate } from "../locate"
import type { Target } from "../schema"

export const expectVisible = async (page: Page, targets: Target[]): Promise<void> => {
  for (const target of targets) {
    await expect(locate(page, target).first(), describeTarget(target)).toBeVisible()
  }
}

// Role queries only see what assistive technology sees, so "hidden" means no match at all.
export const expectHidden = async (page: Page, targets: Target[]): Promise<void> => {
  for (const target of targets) {
    await expect(locate(page, target), describeTarget(target)).toHaveCount(0)
  }
}
