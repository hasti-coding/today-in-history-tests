import { daySlug, wallClockDate } from "../engine/calendar"
import { loadCatalogue } from "../engine/load"
import { type CatalogueName, catalogues } from "../engine/schema"

// Validates every catalogue and the rules that span more than one of them.
// Run with `npm run cases:check`; exits non-zero with a readable list of problems.

const pageBudget = 30

const problems: string[] = []
const loaded = new Map<CatalogueName, unknown>()

for (const name of Object.keys(catalogues) as CatalogueName[]) {
  try {
    loaded.set(name, loadCatalogue(name))
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error))
  }
}

const rowCount = (catalogue: unknown): number => {
  if (Array.isArray(catalogue)) return catalogue.length
  const cases = (catalogue as { cases?: unknown[] }).cases
  return cases?.length ?? 0
}

// Distinct pages opened by the suites that run without credentials. The live site should
// see a small, known set of pages per run, so the catalogues are held to a budget.
const publicRoutes = (): Set<string> => {
  const routes = new Set<string>()
  const add = (route: string) => routes.add(route.split(/[?#]/)[0]?.replace(/\/$/, "") || "/")

  for (const name of ["pages", "links", "meta", "viewports", "a11y"] as const) {
    for (const row of loadCatalogue(name)) add(row.route)
  }
  for (const name of ["navigation", "interactions"] as const) {
    for (const row of loadCatalogue(name)) {
      add(row.start)
      if (row.expect.path !== undefined) add(row.expect.path)
    }
  }
  const clock = loadCatalogue("clock")
  for (const row of clock.cases) add(clock.surfaces[row.surface]?.route ?? "/")
  for (const row of loadCatalogue("dates").cases) {
    if (row.missing !== undefined) add(`/${row.missing}`)
    else if (row.date === "today") add(`/${daySlug(wallClockDate(new Date(), "UTC"))}`)
    else if (row.date !== undefined) add(`/${row.date}`)
  }
  return routes
}

if (problems.length === 0) {
  const routes = publicRoutes()
  if (routes.size > pageBudget) {
    problems.push(
      `The public catalogues open ${routes.size} distinct pages; the budget is ${pageBudget}. ` +
        "Reuse a route that is already covered or drop a row."
    )
  }
  for (const [name, catalogue] of loaded) {
    console.log(`${name.padEnd(13)} ${String(rowCount(catalogue)).padStart(3)} rows`)
  }
  console.log(`\ndistinct public pages: ${routes.size} of ${pageBudget}`)
}

if (problems.length > 0) {
  console.error(problems.join("\n\n"))
  process.exit(1)
}

console.log("all catalogues are valid")
