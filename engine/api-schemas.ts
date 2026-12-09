import { z } from "zod"

// Response contracts for the JSON endpoints the public pages call. Each schema lists the
// fields the pages read; extra fields are allowed so additive API changes do not fail a run.

const month = z.number().int().min(1).max(12)
const day = z.number().int().min(1).max(31)

const notableEvent = z.object({
  id: z.number().int(),
  title: z.string(),
  event: z.string().min(1),
  day,
  month,
  // negative for years BC
  year: z.number().int().nullable(),
  category: z.object({ id: z.number().int(), name: z.string().min(1) }),
  slug: z.string().min(1),
  enrichedText: z.string().nullish(),
  imagePath: z.string().nullish()
})

const notableEvents = z.object({
  date: z.object({ slug: z.string().min(1), day, month, monthName: z.string().min(1) }),
  events: z.array(notableEvent).min(1),
  total: z.number().int().nonnegative()
})

const headlines = z.array(z.object({ month, day, headline: z.string().min(1) })).min(1)

const featuredEvent = z.object({
  id: z.string().min(1),
  date: z.iso.date(),
  title: z.string().min(1),
  year: z.number().int().nullable(),
  summary: z.string().min(1),
  hero_image_url: z.string().nullish()
})

// A visitor without a session gets a JSON null.
const anonymousSession = z.null()

export const responseSchemas = { notableEvents, headlines, featuredEvent, anonymousSession }

export type ResponseSchemaName = keyof typeof responseSchemas

export const responseSchemaNames = Object.keys(responseSchemas) as [
  ResponseSchemaName,
  ...ResponseSchemaName[]
]
