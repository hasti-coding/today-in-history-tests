import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerMetaTests } from "../engine/runners/meta"

test.describe("meta", () => {
  registerMetaTests(loadCatalogue("meta"))
})
