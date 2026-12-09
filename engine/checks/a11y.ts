import { AxeBuilder } from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import type { A11yCase } from "../schema"

export type AxeResults = Awaited<ReturnType<AxeBuilder["analyze"]>>

const wcagLevels = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]

export const scanAccessibility = (page: Page): Promise<AxeResults> =>
  new AxeBuilder({ page }).withTags(wcagLevels).analyze()

const summarise = (violation: AxeResults["violations"][number]): string =>
  `${violation.impact}: ${violation.id} on ${violation.nodes.length} element(s) - ${violation.help}`

// Violations that fail the row: at an impact listed in failOn and not on the known list.
export const blockingViolations = (results: AxeResults, row: A11yCase): string[] =>
  results.violations
    .filter((violation) => row.failOn.some((impact) => impact === violation.impact))
    .filter((violation) => !row.known.includes(violation.id))
    .map(summarise)

// Known rule ids that did not show up in this scan, so the list can be trimmed.
export const resolvedKnown = (results: AxeResults, row: A11yCase): string[] =>
  row.known.filter((id) => !results.violations.some((violation) => violation.id === id))
