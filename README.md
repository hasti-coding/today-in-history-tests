# today-in-history-tests

Playwright + TypeScript tests for [Today In History](https://todayinhistory.app). The suite
exercises the public, signed-out pages of the live site and only reads: it never signs up,
logs in, submits a form or starts a game or a conversation.

Test cases are data. Each YAML file in `cases/` is a catalogue, each row in it becomes one
Playwright test, and a small engine in `engine/` does the turning.

## quick start

```bash
npm install
npx playwright install chromium
npm test                 # desktop + phone against https://todayinhistory.app
npm run report           # open the HTML report of the last run
```

Other commands:

| command                                       | what it does                                       |
| --------------------------------------------- | -------------------------------------------------- |
| `npm run test:desktop` / `npm run test:phone` | one project only                                   |
| `npx playwright test -g "29 February"`        | rows whose name matches                            |
| `npm run cases:check`                         | validate every catalogue without opening a browser |
| `npm run typecheck`                           | `tsc --noEmit`                                     |
| `npm run lint` / `npm run format`             | Biome check / Biome check with fixes               |

Copy `.env.example` to `.env` to point the suite somewhere else; with no `.env` it runs
against the production site.

## what it covers

| catalogue           | rows are                                                                          | checked through        |
| ------------------- | --------------------------------------------------------------------------------- | ---------------------- |
| `pages.yaml`        | pages and their structure: status, title, landmarks, headings, links, form fields | `runners/pages.ts`     |
| `dates.yaml`        | date pages such as `/february-29/`, and dates that must not exist                 | `runners/dates.ts`     |
| `clock.yaml`        | which day the site shows as "today" for a given clock and time zone               | `runners/clock.ts`     |
| `navigation.yaml`   | click paths and redirects, and where they land                                    | `runners/flows.ts`     |
| `interactions.yaml` | sign-in dialog, header search, cookie notice                                      | `runners/flows.ts`     |
| `links.yaml`        | header, footer and date links answer without 4xx/5xx                              | `runners/links.ts`     |
| `meta.yaml`         | title, description, canonical, Open Graph, JSON-LD                                | `runners/meta.ts`      |
| `resources.yaml`    | `robots.txt`, sitemap index, web app manifest                                     | `runners/resources.ts` |
| `api.yaml`          | GET-only contracts for the JSON endpoints the public pages call                   | `runners/api.ts`       |
| `viewports.yaml`    | phone, tablet-width and desktop layout                                            | `runners/viewports.ts` |
| `a11y.yaml`         | axe scans of key pages                                                            | `runners/a11y.ts`      |
| `signed-in.yaml`    | signed-in scaffold, skipped without credentials                                   | `runners/flows.ts`     |

## add a test by adding a row

This is a complete test, taken from `cases/pages.yaml`:

```yaml
- name: cookie policy
  route: /cookies/
  title: "^Cookie Policy$"
  h1: Cookie Policy
  headings:
    - What Are Cookies
    - Necessary Cookies
    - Analytics Cookies
    - Managing Your Preferences
```

To cover another page, append a row with its own `name`, `route`, `title` and `h1`, then:

```bash
npm run cases:check                      # is the row well formed?
npx playwright test -g "cookie policy"   # run just that row
```

No TypeScript changes are needed. Every catalogue starts with a comment that lists its
fields. A typo does not slip through as a silently skipped check; loading stops with the
file, the row and the field:

```text
cases/pages.yaml is not a valid catalogue (2 problems):
  - row 2 "home page": route: must be a site path that starts with /
  - row 2 "home page": Unrecognized key: "titel"
```

Rows find elements the way a screen reader does, by role and accessible name
(`{ role: link, name: Today, within: main-nav }`), and assert structure that stays put.
What changes every day, such as the events themselves, is only counted, never quoted.

## how a row becomes a test

1. A suite file wires one catalogue to one runner and does nothing else:

   ```ts
   // suites/pages.test.ts
   test.describe("pages", () => {
     registerPageTests(loadCatalogue("pages"))
   })
   ```

2. `engine/load.ts` reads `cases/pages.yaml` and validates it against the zod schema in
   `engine/schema.ts`. Row types are inferred from the schemas, so runners and catalogues
   cannot drift apart.
3. The runner in `engine/runners/` loops over the rows and registers a test for each:

   ```ts
   for (const c of cases) {
     test(c.name, { tag: c.tags }, async ({ page }) => {
       const response = await page.goto(c.route, { waitUntil: "domcontentloaded" })
       expect(response?.status(), `status of ${c.route}`).toBe(c.status)
       await expectLandmarks(page, c.landmarks)
       await expectHeadingOne(page, c.h1)
       // ...
     })
   }
   ```

4. The assertions live in `engine/checks/` (landmarks, headings, links, meta, a11y, layout,
   steps) and are shared by the runners.

A new kind of check means a new field in the schema and a few lines in a check. A new test
of an existing kind is a row.

## dates and time zones

The site decides what "today" is in the browser. The home page, `/today/` and the app
header all read the visitor's own clock and time zone and build the date link from it
(`/february-29`); the server is not asked what day it is. So the suite controls the
browser instead of the server: each row of `cases/clock.yaml` opens the site in a time
zone (Playwright `timezoneId`) with the clock pinned to an instant (`page.clock`) and
states the local date the visitor must see.

```yaml
- name: half past midnight UTC on New Year's Day is 1 January
  surface: home
  timeZone: UTC
  now: "2025-01-01T00:30:00Z"
  expect: "2025-01-01"

- name: the same instant in Los Angeles is still 31 December
  surface: home
  timeZone: America/Los_Angeles
  now: "2025-01-01T00:30:00Z"
  expect: "2024-12-31"
```

- `surface` names one of the places listed at the top of the file where the site prints
  today's date, with the texts, headings, links and API call that must carry it.
- `expect` is the oracle. The loader checks it against the time zone database, so a row
  that claims the wrong local date fails `cases:check` before any browser starts.
- `now: real` leaves the clock alone and works the date out at run time.
- `follow: true` also clicks the "today" link and checks the date page it lands on.

The date pages themselves are plain addresses and are covered by `cases/dates.yaml`: a
leap day, both ends of the year, today's date and a date that does not exist. Each fixed
row states its neighbours (`previous`, `next`), which is how the suite pins that
28 February links forward to 29 February and 31 December to 1 January.

Two parts of `/today/` are decided by the server, not the browser clock: the featured
event and the "coming up this week" list. Under a pinned clock they keep following the
real date, so the suite covers them with the contract checks in `api.yaml` only.

## projects and tags

| project                     | runs                                                   |
| --------------------------- | ------------------------------------------------------ |
| `desktop-chromium`          | every row except `@phone-only` and the signed-in suite |
| `phone` (Pixel 7 emulation) | rows tagged `@phone` or `@phone-only`                  |
| `auth-setup`, `signed-in`   | the signed-in suite, only with credentials             |

Tags are set per row: `tags: ["@phone"]` also runs a row on the phone, `@phone-only` runs
it there alone.

## staying read-only

The suite runs against a live site, so the engine holds every browser test to a few rules
(`engine/fixtures.ts`):

- Any request that would change data on the site (anything but GET, HEAD or OPTIONS to
  the site or its API) is stopped before it leaves the browser, and the test fails.
- Analytics calls are dropped, and so are the view beacons some pages send to the site's
  own API, so test visits leave no record. Dropped beacons are listed in the report.
- Payment hosts are never contacted.
- The API runner only knows GET, and `api.yaml` lists only endpoints the public pages
  call on their own.

Load is kept low as well: three workers, at most one retry, and `npm run cases:check`
fails once the catalogues open more than 30 distinct pages. Pictures are downloaded only
by the layout and accessibility rows; the other rows check structure and skip them.

## signed-in suite

`cases/signed-in.yaml` is a small scaffold for a signed-in visitor. It runs when
`E2E_EMAIL` and `E2E_PASSWORD` are set: `suites/auth.setup.ts` signs in once through the
login form, saves the session under `.auth/` and the `signed-in` project reuses it.
Without the variables both the setup and the suite are skipped.

The rows have not been run against an account yet; the file header says what they are
based on. They follow the same read-only rules as everything else.

## configuration

| variable                    | default                      | purpose                              |
| --------------------------- | ---------------------------- | ------------------------------------ |
| `BASE_URL`                  | `https://todayinhistory.app` | site under test                      |
| `API_BASE_URL`              | `api.` + the `BASE_URL` host | host for the contract checks         |
| `E2E_EMAIL`, `E2E_PASSWORD` | empty                        | test account for the signed-in suite |

Variables are validated in `engine/env.ts`; a malformed value stops the run with a message.

## ci

`.github/workflows/verify.yml` runs on every push and pull request without touching the
site: `npm ci`, `biome ci`, the type check, `npm run cases:check` and
`npx playwright test --list`. Started by hand (`workflow_dispatch`), it runs the live
suite on desktop Chromium and uploads the HTML report as an artifact.

## license

MIT, see `LICENSE`.
