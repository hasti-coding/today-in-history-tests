import { expect, type Page } from "@playwright/test"
import { landmark } from "../locate"
import type { RegionName } from "../schema"

// Each landmark must be present and visible. Header and footer must also be unique:
// a second banner or contentinfo makes the locator ambiguous and fails the check.
export const expectLandmarks = async (page: Page, landmarks: RegionName[]): Promise<void> => {
  for (const name of landmarks) {
    await expect(landmark(page, name), `${name} landmark`).toBeVisible()
  }
}
