import { type BrowserContext, test as base, expect } from "@playwright/test"
import { env } from "./env"

const readOnlyMethods = new Set(["GET", "HEAD", "OPTIONS"])

const escapeForRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const hostOf = (url: string): string => escapeForRegExp(new URL(url).host)

const siteRequests = new RegExp(`^https?://(${hostOf(env.baseUrl)}|${hostOf(env.apiBaseUrl)})/`)
const analyticsRequests = /^https?:\/\/([^/]+\.)?(posthog\.com|cloudflareinsights\.com)\//
const paymentRequests = /^https?:\/\/(checkout|api)\.stripe\.com\//

// Some pages report a view to the site's own API as they load. Like third-party
// analytics, these are dropped so a test visit leaves no record behind.
const viewBeacons = /^\/v2\/activity\//

// Test visits should not show up in the product's analytics.
export const dropAnalytics = async (context: BrowserContext): Promise<void> => {
  await context.route(analyticsRequests, (route) => route.abort())
}

const heavyResources = new Set(["image", "media"])

type Options = { loadImages: boolean }
type Guards = { siteGuard: undefined }

// Every test built on this `test` runs behind the same guard:
// - analytics calls and view beacons are dropped
// - payment hosts are never reached
// - any other request that would change data on the site is stopped and fails the test
//
// Images and video are not downloaded unless a suite asks for them with
// `test.use({ loadImages: true })`. Structure checks do not need the pixels, and the
// site's pictures run to several megabytes per page.
export const test = base.extend<Guards & Options>({
  loadImages: [false, { option: true }],

  siteGuard: [
    async ({ context, loadImages }, use, testInfo) => {
      const stopped: string[] = []
      const beacons = new Set<string>()

      await context.route(siteRequests, (route) => {
        const request = route.request()
        const call = `${request.method()} ${request.url()}`
        if (readOnlyMethods.has(request.method())) return route.fallback()
        if (viewBeacons.test(new URL(request.url()).pathname)) {
          beacons.add(call)
          return route.abort()
        }
        stopped.push(call)
        return route.abort()
      })
      await context.route(paymentRequests, (route) => {
        stopped.push(`${route.request().method()} ${route.request().url()}`)
        return route.abort()
      })
      await dropAnalytics(context)
      if (!loadImages) {
        await context.route("**/*", (route) =>
          heavyResources.has(route.request().resourceType()) ? route.abort() : route.fallback()
        )
      }

      await use(undefined)

      for (const call of beacons) {
        testInfo.annotations.push({ type: "view beacon dropped", description: call })
      }
      expect(stopped, "requests that would have changed data or reached a payment host").toEqual([])
    },
    { auto: true }
  ]
})

export { expect }
