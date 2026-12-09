import { z } from "zod"
import { responseSchemaNames } from "./api-schemas"
import {
  isCalendarDay,
  isTimeZone,
  parseIsoDate,
  parseMonthDay,
  toIsoDate,
  wallClockDate
} from "./calendar"

const compiles = (source: string): boolean => {
  try {
    new RegExp(source)
    return true
  } catch {
    return false
  }
}

const name = z.string().trim().min(3, "give the row a descriptive name")
const route = z.string().regex(/^\/(?!\/)/, "must be a site path that starts with /")
const pattern = z.string().min(1).refine(compiles, "must be a valid regular expression")
const timeZone = z.string().refine(isTimeZone, "must be an IANA time zone, e.g. Asia/Tokyo")

const monthDay = z
  .string()
  .regex(/^\d{2}-\d{2}$/, "must be written as MM-DD, e.g. 02-29")
  .refine((value) => isCalendarDay(parseMonthDay(value)), "is not a day of the year")

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be written as YYYY-MM-DD")
  .refine((value) => isCalendarDay(parseIsoDate(value)), "is not a calendar date")

// @phone: also runs in the phone project. @phone-only: runs only there.
const tags = z.array(z.enum(["@phone", "@phone-only"])).default([])

const roles = [
  "link",
  "button",
  "heading",
  "textbox",
  "dialog",
  "navigation",
  "search",
  "region",
  "complementary",
  "tab",
  "table",
  "main"
] as const

const regionName = z.enum(["header", "main-nav", "breadcrumb", "main", "footer", "search"])

// Where to look: a named part of the page, or any landmark/dialog by role and accessible name.
const region = z.union([regionName, z.strictObject({ role: z.enum(roles), name: z.string() })], {
  error: `must be one of ${regionName.options.join(", ")} or { role, name }`
})

// An element found the way assistive technology finds it: by role and accessible name.
const target = z
  .strictObject({
    role: z.enum(roles),
    name: z.string().optional(),
    exact: z.boolean().default(true),
    level: z.number().int().min(1).max(6).optional(),
    href: z.string().optional(),
    within: region.optional()
  })
  .refine((value) => value.level === undefined || value.role === "heading", {
    message: "level only applies to headings",
    path: ["level"]
  })

// A link that must exist. Without a name it is matched by href alone.
const link = z.strictObject({
  name: z.string().optional(),
  href: z.string().min(1),
  within: region.optional()
})

// "At least `min` links whose href starts with `hrefPrefix`", optionally in the section
// introduced by a heading. Counts structure without pinning the daily content.
const linkGroup = z.strictObject({
  hrefPrefix: z.string().min(1),
  min: z.number().int().positive(),
  underHeading: z.string().optional()
})

const rows = <Row extends z.ZodType<{ name: string }>>(row: Row) =>
  z
    .array(row)
    .min(1, "a catalogue needs at least one row")
    .superRefine((items, ctx) => {
      const firstUse = new Map<string, number>()
      items.forEach((item, index) => {
        const earlier = firstUse.get(item.name)
        if (earlier === undefined) {
          firstUse.set(item.name, index)
          return
        }
        ctx.addIssue({
          code: "custom",
          message: `name is already used by row ${earlier + 1}; names become test titles and must be unique`,
          path: [index, "name"]
        })
      })
    })

// pages.yaml

const pageCase = z.strictObject({
  name,
  tags,
  route,
  status: z.number().int().min(100).max(599).default(200),
  title: pattern,
  h1: z.string().min(1),
  landmarks: z.array(regionName).default(["header", "main-nav", "main", "footer"]),
  headings: z.array(z.string().min(1)).default([]),
  links: z.array(link).default([]),
  controls: z.array(target).default([])
})

// dates.yaml

const dateCase = z
  .strictObject({
    name,
    tags,
    date: z
      .union([z.literal("today"), monthDay], { error: 'must be "today" or MM-DD, e.g. 02-29' })
      .optional(),
    previous: monthDay.optional(),
    next: monthDay.optional(),
    missing: z
      .string()
      .regex(/^[a-z0-9-]+$/, "must be a URL slug such as february-30")
      .optional()
  })
  .superRefine((row, ctx) => {
    if ((row.date === undefined) === (row.missing === undefined)) {
      ctx.addIssue({ code: "custom", message: "set either date or missing, not both", path: [] })
      return
    }
    const fixedDay = row.date !== undefined && row.date !== "today"
    for (const key of ["previous", "next"] as const) {
      if (fixedDay && row[key] === undefined) {
        ctx.addIssue({ code: "custom", message: "is required for a fixed date", path: [key] })
      }
      if (!fixedDay && row[key] !== undefined) {
        ctx.addIssue({ code: "custom", message: "only applies to a fixed date", path: [key] })
      }
    }
  })

const dateCatalogue = z.strictObject({
  // What every day page must show. Strings may use {date}, {slug}, {month}, {monthSlug},
  // {previous}, {previousSlug}, {next}, {nextSlug} and {baseUrl}.
  day: z.strictObject({
    title: z.string().min(1),
    h1: z.string().min(1),
    canonical: z.string().min(1),
    headings: z.array(z.string().min(1)).default([]),
    links: z.array(link).default([]),
    linkGroups: z.array(linkGroup).default([])
  }),
  // What the site answers for a date that is not on the calendar.
  missing: z.strictObject({
    status: z.number().int().default(404),
    title: z.string().min(1),
    h1: z.string().min(1),
    links: z.array(link).default([])
  }),
  cases: rows(dateCase)
})

// clock.yaml

const surface = z.strictObject({
  route,
  text: z.array(z.string().min(1)).default([]),
  headings: z.array(z.string().min(1)).default([]),
  links: z.array(link).default([]),
  linkGroups: z.array(linkGroup).default([]),
  // API calls the page must make for the day it believes it is (path suffixes)
  requests: z.array(z.string().min(1)).default([]),
  // where the "today" call to action leads
  follow: z.strictObject({ link: z.string().min(1), path: route, h1: z.string().min(1) }).optional()
})

const clockCase = z
  .strictObject({
    name,
    tags,
    surface: z.string().min(1),
    timeZone,
    now: z.union([z.literal("real"), z.iso.datetime()], {
      error: 'must be "real" or a UTC instant such as 2024-02-29T12:00:00Z'
    }),
    expect: isoDate.optional(),
    follow: z.boolean().default(false)
  })
  .superRefine((row, ctx) => {
    if (row.now === "real") {
      if (row.expect !== undefined) {
        ctx.addIssue({
          code: "custom",
          message: "leave out for the real clock; the date is worked out at run time",
          path: ["expect"]
        })
      }
      return
    }
    if (row.expect === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "is required for a fixed clock: the local date the visitor sees",
        path: ["expect"]
      })
      return
    }
    const local = toIsoDate(wallClockDate(new Date(row.now), row.timeZone))
    if (local !== row.expect) {
      ctx.addIssue({
        code: "custom",
        message: `${row.now} in ${row.timeZone} is ${local}, not ${row.expect}`,
        path: ["expect"]
      })
    }
  })

const clockCatalogue = z
  .strictObject({
    // Places where the site shows "today". Strings may use {date}, {slug}, {year},
    // {month}, {monthSlug} and {baseUrl}.
    surfaces: z.record(z.string(), surface),
    cases: rows(clockCase)
  })
  .superRefine((catalogue, ctx) => {
    catalogue.cases.forEach((row, index) => {
      const known = catalogue.surfaces[row.surface]
      if (known === undefined) {
        const names = Object.keys(catalogue.surfaces).join(", ")
        ctx.addIssue({
          code: "custom",
          message: `unknown surface "${row.surface}"; defined surfaces: ${names}`,
          path: ["cases", index, "surface"]
        })
      } else if (row.follow && known.follow === undefined) {
        ctx.addIssue({
          code: "custom",
          message: `surface "${row.surface}" does not define a link to follow`,
          path: ["cases", index, "follow"]
        })
      }
    })
  })

// navigation.yaml, interactions.yaml, signed-in.yaml

const step = z
  .strictObject({
    click: target.optional(),
    press: z.string().min(1).optional(),
    expectVisible: target.optional(),
    expectHidden: target.optional(),
    expectInViewport: target.optional(),
    expectFocused: target.optional()
  })
  .refine((value) => Object.keys(value).length === 1, "a step is exactly one action")

const flowCase = z
  .strictObject({
    name,
    tags,
    start: route,
    steps: z.array(step).default([]),
    expect: z.strictObject({
      path: route.optional(),
      title: pattern.optional(),
      h1: z.string().min(1).optional(),
      headings: z.array(z.string().min(1)).default([]),
      visible: z.array(target).default([]),
      hidden: z.array(target).default([])
    })
  })
  .refine((row) => Object.values(row.expect).some((value) => value?.length), {
    message: "expect at least one outcome",
    path: ["expect"]
  })

// links.yaml

const linkCase = z.strictObject({
  name,
  tags,
  route,
  within: z.array(region).min(1),
  // only check links whose path matches
  match: pattern.optional(),
  min: z.number().int().positive().default(1),
  // keeps a row from turning into a crawl
  max: z.number().int().positive().max(40).default(25)
})

// meta.yaml

const metaCase = z.strictObject({
  name,
  tags,
  route,
  title: pattern,
  description: z
    .strictObject({ min: z.number().int().positive(), max: z.number().int().positive() })
    .default({ min: 50, max: 320 }),
  canonical: route,
  og: z.strictObject({ type: z.string().min(1), image: pattern }),
  siteName: z.string().min(1).default("Today In History"),
  twitterCard: z.string().min(1).default("summary"),
  jsonLd: z.array(z.string().min(1)).default([])
})

// resources.yaml

const resourceCase = z.strictObject({
  name,
  path: route,
  contentType: z.string().min(1),
  contains: z.array(z.string().min(1)).default([]),
  json: z.record(z.string(), z.unknown()).optional()
})

// api.yaml

const apiCase = z.strictObject({
  name,
  path: route,
  schema: z.enum(responseSchemaNames),
  matches: z.record(z.string(), z.unknown()).optional(),
  length: z.number().int().nonnegative().optional()
})

// viewports.yaml

const viewportCase = z
  .strictObject({
    name,
    tags,
    route,
    viewport: z
      .strictObject({ width: z.number().int().positive(), height: z.number().int().positive() })
      .optional(),
    // compact: navigation behind a menu button. wide: navigation links in the header.
    layout: z.enum(["compact", "wide"]),
    nav: z.array(z.string().min(1)).default([])
  })
  .refine(
    (row) =>
      row.layout !== "compact" || row.viewport !== undefined || row.tags.includes("@phone-only"),
    { message: "a compact row needs a viewport or the @phone-only tag", path: ["layout"] }
  )

// a11y.yaml

const a11yCase = z.strictObject({
  name,
  tags,
  route,
  failOn: z.array(z.enum(["minor", "moderate", "serious", "critical"])).min(1),
  // axe rule ids that are known to fail today; they are reported, not asserted
  known: z.array(z.string().min(1)).default([])
})

export const catalogues = {
  pages: rows(pageCase),
  dates: dateCatalogue,
  clock: clockCatalogue,
  navigation: rows(flowCase),
  interactions: rows(flowCase),
  "signed-in": rows(flowCase),
  links: rows(linkCase),
  meta: rows(metaCase),
  resources: rows(resourceCase),
  api: rows(apiCase),
  viewports: rows(viewportCase),
  a11y: rows(a11yCase)
}

export type CatalogueName = keyof typeof catalogues
export type Catalogue<Name extends CatalogueName> = z.infer<(typeof catalogues)[Name]>

export type RegionName = z.infer<typeof regionName>
export type Region = z.infer<typeof region>
export type Target = z.infer<typeof target>
export type LinkExpectation = z.infer<typeof link>
export type LinkGroup = z.infer<typeof linkGroup>
export type Step = z.infer<typeof step>
export type PageCase = z.infer<typeof pageCase>
export type DateCatalogue = z.infer<typeof dateCatalogue>
export type ClockCatalogue = z.infer<typeof clockCatalogue>
export type Surface = z.infer<typeof surface>
export type FlowCase = z.infer<typeof flowCase>
export type LinkCase = z.infer<typeof linkCase>
export type MetaCase = z.infer<typeof metaCase>
export type ResourceCase = z.infer<typeof resourceCase>
export type ApiCase = z.infer<typeof apiCase>
export type ViewportCase = z.infer<typeof viewportCase>
export type A11yCase = z.infer<typeof a11yCase>
