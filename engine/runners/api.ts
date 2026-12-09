import { expect, test } from "@playwright/test"
import { z } from "zod"
import { responseSchemas } from "../api-schemas"
import { env } from "../env"
import type { ApiCase } from "../schema"

// One row of api.yaml -> one test: GET an endpoint the public pages call and hold the
// response against its zod contract. GET is the only method this runner knows.
export const registerApiTests = (cases: ApiCase[]): void => {
  for (const c of cases) {
    test(c.name, async ({ request }) => {
      const response = await request.get(`${env.apiBaseUrl}${c.path}`)
      expect(response.status(), `status of ${c.path}`).toBe(200)
      expect(response.headers()["content-type"]).toContain("application/json")

      const body: unknown = await response.json()
      const contract = responseSchemas[c.schema].safeParse(body)
      const problems = contract.success ? "" : z.prettifyError(contract.error)
      expect(problems, `${c.path} against the ${c.schema} contract`).toBe("")

      if (c.matches !== undefined) expect(body).toMatchObject(c.matches)
      if (c.length !== undefined) expect(body).toHaveLength(c.length)
    })
  }
}
