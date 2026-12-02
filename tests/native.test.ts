import assert from "node:assert/strict"
import test from "node:test"
import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import type * as Fixture from "./fixtures/native/counter"
import type * as KitFixture from "./fixtures/native/kit"
import { load } from "#support"

// Runs a test on Effect UI's TestHost, which mounts any element set's components without a device.
const onTestHost = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | Scope.Scope>) =>
  Effect.runPromise(Effect.scoped(effect).pipe(Effect.provide(TestHost.layer())))

test("a feature in native TSX draws Effect UI's native views, and counts, types and lists", async () => {
  // Once through the JSX runtime a build uses, and once through the one a dev server uses.
  for (const jsxDev of [false, true]) {
    const { Counter } = await load<typeof Fixture>("tests/fixtures/native/counter.tsx", { jsxDev })
    await onTestHost(
      Effect.gen(function* () {
        const root = yield* TestHost.mount(Counter, {})
        const element = (id: string) => root.get(Locator.testId(id)) as TestHost.TestElement
        const props = (id: string) => element(id).props
        const act = (id: string, event: string, payload?: unknown) =>
          Effect.andThen(
            Effect.sync(() => Locator.fire(root.get(Locator.testId(id)), event, payload)),
            TestHost.settle,
          )
        yield* TestHost.settle
        assert.equal(root.text(), "0MinusPlusspread#one#two")

        // The scroll's own settings are its builder's, and a style's properties reach the view.
        assert.deepEqual(props("screen"), {
          testID: "screen",
          horizontal: false,
          contentContainerStyle: { padding: 16 },
        })
        assert.deepEqual(props("plus"), {
          testID: "plus",
          padding: 12,
          borderWidth: 1,
          borderRadius: 8,
          accessibilityLabel: "Plus",
        })
        assert.deepEqual(props("count"), { testID: "count", fontSize: 28 })

        // A press is the action the view gave it. A style list's entry joins once it is not false.
        yield* act("plus", "press")
        yield* act("plus", "press")
        assert.equal(Locator.textOf(element("count")), "2")
        assert.deepEqual(props("count"), { testID: "count", fontSize: 28, color: "red" })
        yield* act("minus", "press")
        assert.deepEqual(props("count"), { testID: "count", fontSize: 28 })

        // An input's text is the state's, and typing reports the new text.
        yield* act("note", "input", { value: "milk " })
        assert.equal(props("note")["value"], "milk ")
        assert.equal(props("note")["placeholder"], "A note")
        yield* act("note", "submit", { value: "milk " })
        assert.equal(props("note")["value"], "milk")

        // Keyed rows, from a fragment, and a key after a spread.
        assert.deepEqual(
          ["tag-one", "tag-two", "spread"].map((id) =>
            Locator.textOf(root.get(Locator.testId(id))),
          ),
          ["#one", "#two", "spread"],
        )
      }),
    )
  }
})

test("the native kit's elements are TSX tags that keep the kit's behaviour", async () => {
  const { Kit } = await load<typeof KitFixture>("tests/fixtures/native/kit.tsx")
  await onTestHost(
    Effect.gen(function* () {
      const root = yield* TestHost.mount(Kit, {})
      const element = (id: string) => root.get(Locator.testId(id)) as TestHost.TestElement
      const act = (id: string, event: string, payload?: unknown) =>
        Effect.andThen(
          Effect.sync(() => Locator.fire(element(id), event, payload)),
          TestHost.settle,
        )
      yield* TestHost.settle

      // Each tag draws the kit's element, with the rest of its props.
      assert.deepEqual(
        ["safe", "press", "link", "image", "pan", "switch", "spinner", "far"].map(
          (id) => element(id).tag,
        ),
        ["safeArea", "view", "view", "image", "view", "switch", "activityIndicator", "virtualView"],
      )
      assert.equal(element("link").props["accessibilityRole"], "link")
      assert.deepEqual(element("image").props["source"], { uri: "https://effect.website/icon.png" })
      assert.equal(element("spinner").props["size"], "large")
      assert.deepEqual(
        ["refresh", "still"].map((id) => [element(id).tag, element(id).props["value"]]),
        [
          ["refreshControl", false],
          ["refreshControl", false],
        ],
      )
      assert.equal(element("refresh").props["tintColor"], "tomato")
      assert.equal(element("sheet").tag, "modal")
      assert.equal(element("sheet").props["presentationStyle"], "pageSheet")
      assert.equal(Locator.textOf(element("sheet")), "A sheet")
      // A view's id names a scroll view an animation follows, unique to the instance.
      assert.match(String(element("list").props["animationSource"]), /Kit-list$/)

      // A press, a drag and a toggle reach the feature through the kit's own handlers.
      yield* act("press", "pressIn", { pageX: 0, pageY: 0 })
      yield* act("press", "press", { pageX: 0, pageY: 0 })
      assert.equal(Locator.textOf(element("press")), "Pressed 1")
      yield* act("pan", "pan", { state: "move", dx: 42, dy: 0 })
      assert.equal(Locator.textOf(element("pan")), "Drag 42")
      assert.equal(Locator.textOf(element("switched")), "Off")
      yield* act("switch", "change", { checked: true })
      assert.equal(Locator.textOf(element("switched")), "On")
      // A pull asks the feature to refresh, and the control shows what the feature says.
      yield* act("refresh", "refresh", {})
      assert.equal(element("refresh").props["value"], true)
      // The fixture's feature ends it on the next pull, and the spinner stops.
      yield* act("refresh", "refresh", {})
      assert.equal(element("refresh").props["value"], false)
      // A modal shows while it is rendered: closing it is the feature's to do.
      yield* act("sheet", "requestClose", {})
      assert.equal(root.all(Locator.testId("sheet")).length, 0)

      // The stack draws its screen from TSX. A virtual view keeps its size while it is far, and
      // draws its content when it is near, reporting each change of mode.
      assert.equal(Locator.textOf(element("screen")), "Home")
      assert.equal(Locator.textOf(element("far")), "")
      assert.equal(element("far").props["minHeight"], 40)
      assert.equal(Locator.textOf(element("near")), "A near row")
      yield* act("far", "modeChange", { mode: "visible" })
      assert.equal(Locator.textOf(element("press")), "Pressed 2")
    }),
  )
})
