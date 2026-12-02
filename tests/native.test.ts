import assert from "node:assert/strict"
import test from "node:test"
import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, type Scope } from "effect"
import type * as Fixture from "./fixtures/native/counter"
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
