import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerPageTests } from "../engine/runners/pages"

test.describe("pages", () => {
  registerPageTests(loadCatalogue("pages"))
})
