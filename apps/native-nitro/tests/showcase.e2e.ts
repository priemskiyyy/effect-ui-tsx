import { expect, test } from "e2e"

// The showcase on NitroUI, on the simulator, found by the same testIDs as on Fabric: the shared
// App's TSX gives its views their testIDs, and the host makes each one an accessibility identifier.

test("the counter counts and restarts", async ({ app, screen }) => {
  await app.open()
  // The first launch waits for NitroUI's dev server to bundle the app.
  await expect(screen.getByTestId("count")).toHaveText("0", { timeout: 60_000 })
  await screen.getByTestId("increment").tap()
  await screen.getByTestId("increment").tap()
  await expect(screen.getByTestId("count")).toHaveText("2")
  await screen.getByTestId("restart").tap()
  await expect(screen.getByTestId("count")).toHaveText("0")
})

test("the task list adds, ticks off and clears", async ({ app, device, screen }) => {
  await app.open()
  const done = screen.getByTestId("tasks-done")
  await screen.scrollUntilVisible(screen.getByTestId("tasks-clear"), { timeout: 60_000 })
  await expect(done).toHaveText("2 of 4")
  // While the keyboard is up, iOS scrolls the page to keep the field in view. A tap on the page
  // closes the keyboard, as the page's scroll only lets taps through to what handles them, and then
  // Add is tapped where it is.
  const draft = screen.getByTestId("task-draft")
  await draft.fill("Ship it")
  await screen.getByText("A list, typed and keyed").tap()
  await expect.poll(() => device.isKeyboardShown()).toBe(false)
  await screen.getByTestId("task-add").tap()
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

test("a card swiped right ships, one swiped left waits", async ({ app, screen }) => {
  await app.open()
  const sorted = screen.getByTestId("sorted")
  await screen.scrollUntilVisible(sorted, { timeout: 60_000 })
  await expect(sorted).toHaveText("0 shipped · 0 later")
  // A drag across the card, slow enough to be a pan and far enough to sort it.
  const drag = async (by: number) => {
    const card = (await screen.getByTestId("card").boundingBox())!
    const y = card.y + card.height / 2
    const x = card.x + card.width / 2
    await screen.swipe({ from: { x, y }, to: { x: x + by, y }, duration: 400 })
  }
  await drag(170)
  await expect(sorted).toHaveText("1 shipped · 0 later")
  await drag(-170)
  await expect(sorted).toHaveText("1 shipped · 1 later")
  // A short drag springs back and sorts nothing.
  await drag(40)
  await expect(sorted).toHaveText("1 shipped · 1 later")
})

test("the animations play and play back", async ({ app, screen }) => {
  await app.open()
  const play = screen.getByTestId("play")
  await screen.scrollUntilVisible(play, { timeout: 60_000 })
  await expect(play).toHaveAccessibleName("Play")
  await play.tap()
  await expect(play).toHaveAccessibleName("Play it back")
  await play.tap()
  await expect(play).toHaveAccessibleName("Play")
})

test("the keyboard reports its height, and Done hides it", async ({ app, device, screen }) => {
  await app.open()
  const height = screen.getByTestId("keyboard-height")
  const done = screen.getByTestId("keyboard-done")
  await screen.scrollUntilVisible(done, { timeout: 60_000 })
  await expect(height).toHaveText("0")
  // Typing brings the keyboard up even once the simulator has seen typed keys, which a plain tap
  // after another test's typing does not.
  await screen.getByTestId("keyboard-field").fill("Hello")
  await expect(height).not.toHaveText("0")
  await expect.poll(() => device.isKeyboardShown()).toBe(true)
  // iOS scrolled the field above the keyboard, which e2e reads only after a scroll of its own.
  await screen.scrollUntilVisible(done)
  await done.tap()
  await expect(height).toHaveText("0")
  await expect.poll(() => device.isKeyboardShown()).toBe(false)
})
