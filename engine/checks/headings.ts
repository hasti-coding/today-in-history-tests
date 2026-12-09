import { expect, type Page } from "@playwright/test"

export const expectHeadingOne = async (page: Page, text: string): Promise<void> => {
  const heading = page.getByRole("heading", { level: 1, name: text, exact: true })
  await expect(heading.first(), `h1 "${text}"`).toBeVisible()
}

export const expectHeadings = async (page: Page, headings: string[]): Promise<void> => {
  for (const text of headings) {
    const heading = page.getByRole("heading", { name: text, exact: true })
    await expect(heading.first(), `heading "${text}"`).toBeVisible()
  }
}
