import { expect, test as base } from "e2e"
import type config from "../e2e.config.ts"

// Each test's fixtures are typed by the targets that run it: an iOS-only test has the device.
const test = base.extend<{}, {}, typeof config>()

// The showcase on a simulator or an emulator, found by the testIDs its TSX gives its views. The
// NitroUI example runs these same tests: its host makes each testID an accessibility identifier.

// First, before any other test types: once the simulator has seen typed keys, it can keep its
// keyboard down. iOS only: the Android emulator's hardware keyboard keeps the soft keyboard down.
test(
  "the keyboard reports its height, and Done hides it",
  { platforms: ["ios"] },
  async ({ app, device, screen }) => {
    await app.open()
    const height = screen.getByTestId("keyboard-height")
    const done = screen.getByTestId("keyboard-done")
    // To the section after the demo, so the field is well inside the screen, clear of its edge.
    await screen.scrollUntilVisible(screen.getByTestId("built-in"), { timeout: 60_000 })
    await expect(height).toHaveText("0")
    // Typing brings the keyboard up even once the simulator has seen typed keys, which a plain tap
    // after another test's typing does not.
    await screen.getByTestId("keyboard-field").fill("Hello")
    await expect(height).not.toHaveText("0")
    await expect.poll(() => device.isKeyboardShown()).toBe(true)
    await done.tap()
    await expect(height).toHaveText("0")
    await expect.poll(() => device.isKeyboardShown()).toBe(false)
  },
)

test("the counter counts and restarts", async ({ app, screen }) => {
  await app.open()
  // The first launch waits for the dev server to bundle the app.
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
  // Clearing asks first, in the platform's alert: Keep keeps them, Clear clears them. Android's
  // dialog shows its buttons in capitals.
  const clear = screen.getByTestId("tasks-clear")
  await screen.scrollUntilVisible(clear)
  await clear.tap()
  await screen.getByRole("button", /^keep$/i).tap()
  await expect(done).toHaveText("3 of 5")
  await clear.tap()
  await screen.getByRole("button", /^clear$/i).tap()
  await expect(done).toHaveText("0 of 2")
  await expect(screen.getByTestId("task-1")).toHaveCount(0)
})

test("the header switches the scheme, and back", async ({ app, screen }) => {
  await app.open()
  // The app starts in the scheme the device is in, whichever that is.
  const scheme = screen.getByTestId("scheme")
  await expect(scheme).toHaveAccessibleName(/^Use the (dark|light) scheme$/, { timeout: 60_000 })
  const first = await scheme.getAttribute("label")
  const other = first === "Use the dark scheme" ? "Use the light scheme" : "Use the dark scheme"
  await scheme.tap()
  await expect(scheme).toHaveAccessibleName(other)
  await scheme.tap()
  await expect(scheme).toHaveAccessibleName(first!)
})

test("a card swiped right ships, one swiped left waits", async ({ app, screen }) => {
  await app.open()
  const sorted = screen.getByTestId("sorted")
  await screen.scrollUntilVisible(sorted, { timeout: 60_000 })
  await expect(sorted).toHaveText("0 shipped · 0 later")
  // A drag across the card, slow enough to be a pan. Its length is a share of the card's width, as
  // a device measures in its own pixels: far enough to sort it, or too short to.
  const drag = async (share: number) => {
    const card = (await screen.getByTestId("card").boundingBox())!
    const y = card.y + card.height / 2
    const x = card.x + card.width / 2
    await screen.swipe({ from: { x, y }, to: { x: x + card.width * share, y }, duration: 400 })
  }
  await drag(0.6)
  await expect(sorted).toHaveText("1 shipped · 0 later")
  await drag(-0.6)
  await expect(sorted).toHaveText("1 shipped · 1 later")
  // A short drag springs back and sorts nothing.
  await drag(0.12)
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

test("a sync spins until it's done, and the switch toggles", async ({ app, screen }) => {
  await app.open()
  const status = screen.getByTestId("sync-status")
  const cellular = screen.getByTestId("cellular-status")
  await screen.scrollUntilVisible(cellular, { timeout: 60_000 })
  await expect(screen.getByTestId("sync-icon")).toBeVisible()
  await expect(status).toHaveText("Not synced yet")
  await screen.getByTestId("sync-now").tap()
  await expect(status).toHaveText("Syncing…")
  await expect(screen.getByTestId("sync-spinner")).toBeVisible()
  await expect(status).toHaveText("Synced once")
  await expect(screen.getByTestId("sync-spinner")).toHaveCount(0)
  await expect(cellular).toHaveText("Wi-Fi only")
  await screen.getByTestId("cellular").tap()
  await expect(cellular).toHaveText("Uses mobile data")
})

test("pulling the page down syncs, and Top scrolls back up", async ({ app, screen }) => {
  await app.open()
  const scheme = screen.getByTestId("scheme")
  await expect(scheme).toBeVisible({ timeout: 60_000 })
  // A pull from the top of the page, past where the refresh control takes it.
  const page = (await screen.getByTestId("page").boundingBox())!
  const x = page.x + page.width / 2
  await screen.swipe({
    from: { x, y: page.y + page.height * 0.15 },
    to: { x, y: page.y + page.height * 0.7 },
    duration: 800,
  })
  const status = screen.getByTestId("sync-status")
  await screen.scrollUntilVisible(status, { timeout: 60_000 })
  await expect(status).toHaveText("Synced once")
  // Far enough down, the page offers its way back.
  const top = screen.getByTestId("to-top")
  await expect(top).toBeVisible()
  await top.tap()
  await expect(scheme).toBeVisible()
  await expect(top).toHaveCount(0)
})

test("Share opens the platform's share sheet", async ({ app, screen }) => {
  await app.open()
  const share = screen.getByTestId("share")
  await screen.scrollUntilVisible(share, { timeout: 60_000 })
  await share.tap()
  await expect(screen.getByText("github.com", { exact: false }).first()).toBeVisible()
})

test("What's new opens in a sheet, and Done closes it", async ({ app, screen }) => {
  await app.open()
  const sheet = screen.getByTestId("news-sheet")
  await screen.getByTestId("news").tap({ timeout: 60_000 })
  await expect(sheet).toBeVisible()
  await screen.getByTestId("news-done").tap()
  await expect(sheet).toHaveCount(0)
})

// iOS only: Android's modal is a full-screen dialog, which Back closes.
test(
  "a swipe down closes the sheet, which opens again",
  { platforms: ["ios"] },
  async ({ app, screen }) => {
    await app.open()
    const news = screen.getByTestId("news")
    const sheet = screen.getByTestId("news-sheet")
    await news.tap({ timeout: 60_000 })
    await expect(sheet).toBeVisible()
    const box = (await sheet.boundingBox())!
    const x = box.x + box.width / 2
    await screen.swipe({
      from: { x, y: box.y + 20 },
      to: { x, y: box.y + box.height * 0.8 },
      duration: 300,
    })
    await expect(sheet).toHaveCount(0)
    await news.tap()
    await expect(sheet).toBeVisible()
  },
)
