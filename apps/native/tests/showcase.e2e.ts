import { expect, test } from "e2e"

// The showcase on the simulator, found by the testIDs its TSX gives its views.

test("the counter counts and restarts", async ({ app, screen }) => {
  await app.open()
  // The first launch waits for Metro to bundle the app.
  await expect(screen.getByTestId("count")).toHaveText("0", { timeout: 60_000 })
  await screen.getByTestId("increment").tap()
  await screen.getByTestId("increment").tap()
  await expect(screen.getByTestId("count")).toHaveText("2")
  await screen.getByTestId("restart").tap()
  await expect(screen.getByTestId("count")).toHaveText("0")
})

test("the task list adds, ticks off and clears", async ({ app, screen }) => {
  await app.open()
  const done = screen.getByTestId("tasks-done")
  await screen.scrollUntilVisible(screen.getByTestId("tasks-clear"), { timeout: 60_000 })
  await expect(done).toHaveText("2 of 4")
  // The keyboard's return key adds the task, and closes the keyboard. While the keyboard is up, iOS
  // scrolls the page to keep the field in view, so the rows are tapped once it's gone.
  const draft = screen.getByTestId("task-draft")
  await draft.fill("Ship it")
  await draft.press("Enter")
  await expect(screen.getByTestId("task-5")).toHaveAccessibleName("Ship it")
  await expect(done).toHaveText("2 of 5")
  await expect(draft).toHaveValue("")
  await screen.getByTestId("task-3").tap()
  await expect(done).toHaveText("3 of 5")
  await screen.getByTestId("tasks-clear").tap()
  await expect(done).toHaveText("0 of 2")
  await expect(screen.getByTestId("task-1")).toHaveCount(0)
})

test("the header switches the scheme", async ({ app, screen }) => {
  await app.open()
  const scheme = screen.getByTestId("scheme")
  await expect(scheme).toHaveAccessibleName("Use the dark scheme", { timeout: 60_000 })
  await scheme.tap()
  await expect(scheme).toHaveAccessibleName("Use the light scheme")
  await scheme.tap()
  await expect(scheme).toHaveAccessibleName("Use the dark scheme")
})
