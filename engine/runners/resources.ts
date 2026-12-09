import { expect, test } from "@playwright/test"
import type { ResourceCase } from "../schema"
import { render, siteVars } from "../template"

// One row of resources.yaml -> one test: GET a static file and check type and content.
export const registerResourceTests = (cases: ResourceCase[]): void => {
  for (const c of cases) {
    test(c.name, async ({ request }) => {
      const response = await request.get(c.path)
      expect(response.status(), `status of ${c.path}`).toBe(200)
      expect(response.headers()["content-type"]).toContain(c.contentType)

      const body = await response.text()
      for (const text of c.contains) expect(body).toContain(render(text, siteVars()))
      if (c.json !== undefined) expect(JSON.parse(body)).toMatchObject(c.json)
    })
  }
}
