import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerResourceTests } from "../engine/runners/resources"

test.describe("resources", () => {
  registerResourceTests(loadCatalogue("resources"))
})
