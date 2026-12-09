import {
  dayAfter,
  dayBefore,
  dayLabel,
  daySlug,
  type MonthDay,
  monthLabel,
  monthSlug
} from "./calendar"
import { env } from "./env"
import type { LinkExpectation, LinkGroup } from "./schema"

export type TemplateVars = Record<string, string | number>

// Replaces {placeholders} in catalogue strings. An unknown placeholder is a catalogue mistake.
export const render = (template: string, vars: TemplateVars): string =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = vars[key]
    if (value === undefined) {
      const known = Object.keys(vars).join(", ")
      throw new Error(`Unknown placeholder {${key}} in "${template}". Available: ${known}`)
    }
    return String(value)
  })

export const renderAll = (templates: string[], vars: TemplateVars): string[] =>
  templates.map((template) => render(template, vars))

export const renderLinks = (links: LinkExpectation[], vars: TemplateVars): LinkExpectation[] =>
  links.map((link) => ({
    ...link,
    name: link.name === undefined ? undefined : render(link.name, vars),
    href: render(link.href, vars)
  }))

export const renderLinkGroups = (groups: LinkGroup[], vars: TemplateVars): LinkGroup[] =>
  groups.map((group) => ({
    ...group,
    hrefPrefix: render(group.hrefPrefix, vars),
    underHeading: group.underHeading === undefined ? undefined : render(group.underHeading, vars)
  }))

export const siteVars = (): TemplateVars => ({ baseUrl: env.baseUrl })

export const dayVars = (date: MonthDay): TemplateVars => ({
  ...siteVars(),
  date: dayLabel(date),
  slug: daySlug(date),
  month: monthLabel(date),
  monthSlug: monthSlug(date)
})

export const neighbourVars = (
  date: MonthDay,
  previous: MonthDay = dayBefore(date),
  next: MonthDay = dayAfter(date)
): TemplateVars => ({
  ...dayVars(date),
  previous: dayLabel(previous),
  previousSlug: daySlug(previous),
  next: dayLabel(next),
  nextSlug: daySlug(next)
})
