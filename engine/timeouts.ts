// One place for the waits, shared by the Playwright config and the engine.
export const timeouts = {
  test: 60_000,
  expect: 10_000,
  action: 10_000,
  // also used for assertions that have to sit through a page load
  navigation: 30_000
}
