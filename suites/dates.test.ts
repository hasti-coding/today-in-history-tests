import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerDateTests } from "../engine/runners/dates"

test.describe("dates", () => {
  registerDateTests(loadCatalogue("dates"))
})
