import path from "node:path"
import { config } from "dotenv"
import { z } from "zod"

config({ quiet: true })

const blankAsUnset = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value

const httpUrl = z.url({ protocol: /^https?$/, error: "must be an http(s) URL" })

const envSchema = z
  .object({
    BASE_URL: z.preprocess(blankAsUnset, httpUrl.default("https://todayinhistory.app")),
    API_BASE_URL: z.preprocess(blankAsUnset, httpUrl.optional()),
    E2E_EMAIL: z.preprocess(blankAsUnset, z.email().optional()),
    E2E_PASSWORD: z.preprocess(blankAsUnset, z.string().min(1).optional())
  })
  .refine((vars) => (vars.E2E_EMAIL === undefined) === (vars.E2E_PASSWORD === undefined), {
    message: "E2E_EMAIL and E2E_PASSWORD must be set together or both left empty",
    path: ["E2E_PASSWORD"]
  })

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  throw new Error(`Invalid environment, see .env.example:\n${z.prettifyError(parsed.error)}`)
}

const vars = parsed.data
const site = new URL(vars.BASE_URL)

export type Credentials = { email: string; password: string }

const credentials: Credentials | undefined =
  vars.E2E_EMAIL !== undefined && vars.E2E_PASSWORD !== undefined
    ? { email: vars.E2E_EMAIL, password: vars.E2E_PASSWORD }
    : undefined

export const env = {
  baseUrl: site.origin,
  // The pages call their API on "api." + their own host; the contract checks follow them there.
  apiBaseUrl: new URL(vars.API_BASE_URL ?? `${site.protocol}//api.${site.host}`).origin,
  credentials
}

export const authFile = path.join(__dirname, "..", ".auth", "user.json")
