import { test } from "@playwright/test"
import { loadCatalogue } from "../engine/load"
import { registerClockTests } from "../engine/runners/clock"

test.describe("clock", () => {
  registerClockTests(loadCatalogue("clock"))
})
