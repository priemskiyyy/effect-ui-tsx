import assert from "node:assert/strict"
import test from "node:test"
import * as Native from "@effect/ui-native/Native"
import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, Layer } from "effect"
import { TestClock } from "effect/testing"
import { load } from "../../../tests/load.ts"
import type * as Showcase from "../src/index.ts"

// The native showcase in Node: the same TSX the simulator runs, mounted on Effect UI's TestHost and
// found by the testIDs the e2e tests tap.
test("the native showcase counts, switches scheme, sorts cards, plays, keeps its tasks and syncs", async () => {
  const { App, ApplyScheme } = await load<typeof Showcase>("apps/native/src/index.ts")
  const schemes: Array<string> = []
  const applyScheme = ApplyScheme.toLayer(({ scheme }) => Effect.sync(() => schemes.push(scheme)))
  // An iOS device whose alerts are answered with the next button in line, by its index.
  const alerts: Array<unknown> = []
  const answers: Array<string> = []
  const device = Layer.succeed(Native.Device, {
    os: "ios",
    on: () => () => {},
    module: (name) =>
      name === "AlertManager"
        ? {
            alertWithArgs: (args: { readonly title: string }, answer: (index: string) => void) => {
              alerts.push(args.title)
              answer(answers.shift() ?? "0")
            },
          }
        : undefined,
    blur: () => {},
    color: (color) => color,
  })
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* TestHost.mount(App, {
          engine: "Node",
          initialDark: false,
          mono: "Menlo",
        })
        const element = (id: string) => root.get(Locator.testId(id)) as TestHost.TestElement
        const text = (id: string) => Locator.textOf(element(id))
        const act = (id: string, event: string, payload?: unknown) =>
          Effect.andThen(
            Effect.sync(() => Locator.fire(element(id), event, payload)),
            TestHost.settle,
          )
        yield* TestHost.settle

        // What's new opens in its sheet, and closes from Done or the platform's request.
        yield* act("news", "press")
        assert.equal(element("news-sheet").tag, "view")
        yield* act("news-done", "press")
        assert.equal(root.all(Locator.testId("news-sheet")).length, 0)

        // The counter, and its restart.
        assert.equal(text("count"), "0")
        yield* act("increment", "press")
        yield* act("increment", "press")
        assert.equal(text("count"), "2")
        yield* act("restart", "press")
        assert.equal(text("count"), "0")

        // The scheme toggle shows the other scheme through the engine's ApplyScheme.
        assert.equal(element("scheme").props["accessibilityLabel"], "Use the dark scheme")
        yield* act("scheme", "press")
        assert.equal(element("scheme").props["accessibilityLabel"], "Use the light scheme")
        yield* act("scheme", "press")
        assert.deepEqual(schemes, ["dark", "light"])

        // A card dragged far enough flies off to its side, and the next is on top once it lands.
        // One let go short of either side stays.
        const drag = (dx: number) =>
          Effect.gen(function* () {
            yield* act("card", "panStart", { dx: 0, dy: 0, vx: 0, vy: 0 })
            yield* act("card", "pan", { dx, dy: 0, vx: 0, vy: 0 })
            yield* act("card", "panEnd", { dx, dy: 0, vx: 0, vy: 0 })
            yield* act("card", "animationEnd")
          })
        assert.equal(text("sorted"), "0 shipped · 0 later")
        yield* drag(150)
        assert.equal(text("sorted"), "1 shipped · 0 later")
        yield* drag(-150)
        assert.equal(text("sorted"), "1 shipped · 1 later")
        yield* drag(30)
        assert.equal(text("sorted"), "1 shipped · 1 later")

        // The lanes play and play back.
        assert.equal(element("play").props["accessibilityLabel"], "Play")
        yield* act("play", "press")
        assert.equal(element("play").props["accessibilityLabel"], "Play it back")

        // A task is typed and added, ticked off, and cleared with the rest that are done.
        assert.equal(text("tasks-done"), "2 of 4")
        yield* act("task-draft", "input", { value: "Ship it" })
        yield* act("task-add", "press")
        assert.equal(element("task-5").props["accessibilityLabel"], "Ship it")
        assert.equal(element("task-draft").props["value"], "")
        yield* act("task-3", "press")
        assert.equal(text("tasks-done"), "3 of 5")
        // Clearing asks first: Keep keeps them, and Clear clears them.
        answers.push("0", "1")
        yield* act("tasks-clear", "press")
        assert.equal(text("tasks-done"), "3 of 5")
        yield* act("tasks-clear", "press")
        assert.equal(text("tasks-done"), "0 of 2")
        assert.deepEqual(alerts, ["Clear 3 done tasks?", "Clear 3 done tasks?"])
        assert.equal(root.all(Locator.testId("task-1")).length, 0)

        // A sync spins until it's done, from the button or from a pull on the page, and the page
        // shows it refreshing meanwhile.
        assert.equal(text("sync-status"), "Not synced yet")
        yield* act("sync-now", "press")
        assert.equal(text("sync-status"), "Syncing…")
        assert.equal(element("page-refresh").props["value"], true)
        yield* TestClock.adjust("1200 millis")
        yield* TestHost.settle
        assert.equal(text("sync-status"), "Synced once")
        assert.equal(root.all(Locator.testId("sync-spinner")).length, 0)
        yield* act("page-refresh", "refresh")
        assert.equal(text("sync-status"), "Syncing…")
        // A second pull while it syncs starts nothing more.
        yield* act("page-refresh", "refresh")
        yield* TestClock.adjust("1200 millis")
        yield* TestHost.settle
        assert.equal(text("sync-status"), "Synced 2 times")
        yield* TestClock.adjust("1200 millis")
        yield* TestHost.settle
        assert.equal(text("sync-status"), "Synced 2 times")

        // The switch.
        assert.equal(text("cellular-status"), "Wi-Fi only")
        yield* act("cellular", "change", { checked: true })
        assert.equal(text("cellular-status"), "Uses mobile data")

        // Scrolled past the hero, the page offers its way back to the top, and only then.
        assert.equal(root.all(Locator.testId("to-top")).length, 0)
        yield* act("page", "scroll", { x: 0, y: 900 })
        assert.equal(root.all(Locator.testId("to-top")).length, 1)
        yield* act("page", "scroll", { x: 0, y: 40 })
        assert.equal(root.all(Locator.testId("to-top")).length, 0)
      }),
    ).pipe(
      // The sync's moment of work passes when the test says so.
      Effect.provide(Layer.mergeAll(TestHost.layer(), applyScheme, device, TestClock.layer())),
    ),
  )
})
