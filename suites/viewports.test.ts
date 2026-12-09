import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerViewportTests } from "../engine/runners/viewports"

test.describe("viewports", () => {
  registerViewportTests(loadCatalogue("viewports"))
})
