import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerApiTests } from "../engine/runners/api"

test.describe("api", () => {
  registerApiTests(loadCatalogue("api"))
})
