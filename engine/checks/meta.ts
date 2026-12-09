import { expect, type Page } from "@playwright/test"
import { env } from "../env"
import type { MetaCase } from "../schema"

const readHead = (page: Page) =>
  page.evaluate(() => {
    const content = (selector: string) =>
      document.querySelector(selector)?.getAttribute("content") ?? null
    return {
      lang: document.documentElement.lang,
      title: document.title,
      description: content('meta[name="description"]'),
      canonicals: [...document.querySelectorAll('link[rel="canonical"]')].map((link) =>
        link.getAttribute("href")
      ),
      ogTitle: content('meta[property="og:title"]'),
      ogDescription: content('meta[property="og:description"]'),
      ogType: content('meta[property="og:type"]'),
      ogUrl: content('meta[property="og:url"]'),
      ogImage: content('meta[property="og:image"]'),
      ogSiteName: content('meta[property="og:site_name"]'),
      twitterCard: content('meta[name="twitter:card"]'),
      jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map(
        (script) => script.textContent ?? ""
      )
    }
  })

const structuredDataTypes = (blocks: string[]): string[] =>
  blocks.flatMap((block) => {
    const data: unknown = JSON.parse(block)
    const items = Array.isArray(data) ? data : [data]
    return items.flatMap((item) => (item as { "@type"?: string | string[] })["@type"] ?? [])
  })

// Soft assertions: one run lists every tag that is off instead of stopping at the first.
// Returns every canonical URL found so the caller can report duplicates.
export const expectMeta = async (page: Page, row: MetaCase): Promise<(string | null)[]> => {
  const head = await readHead(page)
  const canonical = `${env.baseUrl}${row.canonical}`

  expect.soft(head.lang, "html lang").toBe("en")
  expect.soft(head.title, "title").toMatch(new RegExp(row.title))
  expect.soft(head.description, "meta description").not.toBeNull()
  const length = head.description?.length ?? 0
  expect.soft(length, "description length").toBeGreaterThanOrEqual(row.description.min)
  expect.soft(length, "description length").toBeLessThanOrEqual(row.description.max)
  expect.soft(head.canonicals[0], "canonical").toBe(canonical)
  expect.soft(head.ogTitle, "og:title repeats the title").toBe(head.title)
  expect.soft(head.ogDescription, "og:description repeats the description").toBe(head.description)
  expect.soft(head.ogUrl, "og:url repeats the canonical").toBe(canonical)
  expect.soft(head.ogType, "og:type").toBe(row.og.type)
  expect.soft(head.ogImage ?? "", "og:image").toMatch(new RegExp(row.og.image))
  expect.soft(head.ogSiteName, "og:site_name").toBe(row.siteName)
  expect.soft(head.twitterCard, "twitter:card").toBe(row.twitterCard)
  expect
    .soft(structuredDataTypes(head.jsonLd), "JSON-LD types")
    .toEqual(expect.arrayContaining(row.jsonLd))

  return head.canonicals
}
