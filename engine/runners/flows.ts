import { expectOutcome } from "../checks/outcome"
import { describeStep, runStep } from "../checks/steps"
import { test } from "../fixtures"
import type { FlowCase } from "../schema"

type FlowOptions = { tags?: string[] }

// One row of a flow catalogue -> one test: open `start`, run the steps in order, then
// check where the visitor ended up.
export const registerFlowTests = (cases: FlowCase[], options: FlowOptions = {}): void => {
  for (const c of cases) {
    const tag = [...c.tags, ...(options.tags ?? [])]

    test(c.name, { tag }, async ({ page }) => {
      await page.goto(c.start, { waitUntil: "domcontentloaded" })
      for (const step of c.steps) {
        await test.step(describeStep(step), () => runStep(page, step))
      }
      await expectOutcome(page, c.expect)
    })
  }
}
