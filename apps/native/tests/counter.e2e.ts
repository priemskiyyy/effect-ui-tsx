import { expect, test } from "e2e"

test("the TSX counter counts on the phone", async ({ app, screen }) => {
  await app.open()
  // The first launch waits for Metro to bundle the app.
  await expect(screen.getByTestId("count")).toHaveText("0", { timeout: 60_000 })
  await screen.getByTestId("increment").tap()
  await screen.getByTestId("increment").tap()
  await expect(screen.getByTestId("count")).toHaveText("2")
})
