import { env } from "../engine/env"
import { test } from "../engine/fixtures"
import { loadCatalogue } from "../engine/load"
import { registerFlowTests } from "../engine/runners/flows"

test.describe("signed in", () => {
  test.skip(env.credentials === undefined, "E2E_EMAIL and E2E_PASSWORD are not set")

  registerFlowTests(loadCatalogue("signed-in"), { tags: ["@auth"] })
})
