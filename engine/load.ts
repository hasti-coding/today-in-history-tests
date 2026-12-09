import { readFileSync } from "node:fs"
import path from "node:path"
import { parse } from "yaml"
import type { z } from "zod"
import { type Catalogue, type CatalogueName, catalogues } from "./schema"

export const casesDir = path.join(__dirname, "..", "cases")

const isRecord = (value: unknown): value is Record<PropertyKey, unknown> =>
  typeof value === "object" && value !== null

const fieldPath = (segments: PropertyKey[]): string =>
  segments.reduce<string>((text, segment) => {
    if (typeof segment === "number") return `${text}[${segment}]`
    return text === "" ? String(segment) : `${text}.${String(segment)}`
  }, "")

// Turns an issue path into "row 3 "leap day": links[0].href" so the faulty row is easy to find.
const locateIssue = (raw: unknown, segments: PropertyKey[]): string => {
  let node = raw
  for (const [index, segment] of segments.entries()) {
    const parent = node
    node = isRecord(parent) ? parent[segment] : undefined
    if (Array.isArray(parent) && typeof segment === "number" && isRecord(node) && "name" in node) {
      const field = fieldPath(segments.slice(index + 1))
      const row = `row ${segment + 1} "${String(node.name)}"`
      return field === "" ? row : `${row}: ${field}`
    }
  }
  return fieldPath(segments) || "(top level)"
}

const describeProblems = (file: string, raw: unknown, error: z.ZodError): string => {
  const lines = error.issues.map((issue) => `  - ${locateIssue(raw, issue.path)}: ${issue.message}`)
  const count = lines.length === 1 ? "1 problem" : `${lines.length} problems`
  return `${file} is not a valid catalogue (${count}):\n${lines.join("\n")}`
}

export const parseCatalogue = <Name extends CatalogueName>(
  name: Name,
  raw: unknown,
  file = `cases/${name}.yaml`
): Catalogue<Name> => {
  const result = catalogues[name].safeParse(raw)
  if (!result.success) throw new Error(describeProblems(file, raw, result.error))
  return result.data as Catalogue<Name>
}

export const loadCatalogue = <Name extends CatalogueName>(name: Name): Catalogue<Name> => {
  const file = `cases/${name}.yaml`
  let raw: unknown
  try {
    raw = parse(readFileSync(path.join(casesDir, `${name}.yaml`), "utf8"))
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(`${file} could not be read: ${reason}`)
  }
  return parseCatalogue(name, raw, file)
}
