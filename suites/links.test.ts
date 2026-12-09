import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerLinkTests } from "../engine/runners/links"

test.describe("links", () => {
  registerLinkTests(loadCatalogue("links"))
})
