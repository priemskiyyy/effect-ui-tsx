import { expect, test } from "e2e"

// NitroUI's views don't expose an accessibility identifier yet, so `testID` can't reach iOS's
// accessibility tree. The test finds the counter by the text it shows, as a person would.
test("the counter counts taps and resets", async ({ app, screen }) => {
  await app.open()
  await expect(screen.getByText("Not tapped yet")).toBeVisible({ timeout: 60_000 })
  await screen.getByText("Increment").tap()
  await expect(screen.getByText("Tapped once")).toBeVisible()
  await screen.getByText("Increment").tap()
  await expect(screen.getByText("Tapped 2 times")).toBeVisible()
  await screen.getByText("Reset").tap()
  await expect(screen.getByText("Not tapped yet")).toBeVisible()
})
