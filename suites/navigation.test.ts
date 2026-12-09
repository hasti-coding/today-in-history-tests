import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerFlowTests } from "../engine/runners/flows"

test.describe("navigation", () => {
  registerFlowTests(loadCatalogue("navigation"))
})
