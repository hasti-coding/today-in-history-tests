import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerA11yTests } from "../engine/runners/a11y"

test.describe("a11y", () => {
  registerA11yTests(loadCatalogue("a11y"))
})
