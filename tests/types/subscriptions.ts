import { Subscription } from "@effect/ui"
import { HtmlSubscription } from "@effect/ui/html"
import { Effect, FileSystem, Schema, Stream } from "effect"
import { component, controller, model, type Controller } from "effect-ui-tsx"
import type { Component } from "@effect/ui"
import type { Clock } from "../../examples/clock/module"

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T
type RequirementsOf<C> = C extends Controller<any, any, any, any, any, infer R> ? R : never

const clock = controller(model({ seconds: 0, running: false }))
  .props({ step: Schema.Number })
  .actions(({ on, set }) => ({
    tick: on({ by: Schema.Number }, (state, { by }) => ({ ...state, seconds: state.seconds + by })),
    setRunning: set("running"),
  }))

// 1. A stream that runs while the state asks for it, and a document event.
const ticking = clock.subscriptions(({ state, props, action }) => [
  state.running &&
    Subscription.make("tick", props.step, () =>
      Stream.fromEffect(Effect.as(Effect.sleep("1 second"), action.tick({ by: props.step }))),
    ),
  HtmlSubscription.onDocument("keydown", ({ key }) =>
    key === "Escape" ? action.setRunning(false) : undefined,
  ),
])
export type NothingRequired = Assert<Equal<RequirementsOf<typeof ticking>, never>>

// 2. What a subscription's stream needs becomes a requirement of the feature.
const needy = clock.subscriptions(({ action }) => [
  Subscription.make("files", 0, () =>
    Stream.fromEffect(
      Effect.gen(function* () {
        yield* FileSystem.FileSystem
        return action.tick({ by: 1 })
      }),
    ),
  ),
])
export type RequiresFiles = Assert<Equal<RequirementsOf<typeof needy>, FileSystem.FileSystem>>

// 3. No subscriptions at all.
const quiet = clock.subscriptions(() => [])
export type QuietRequiresNothing = Assert<Equal<RequirementsOf<typeof quiet>, never>>

// Rejections.
clock.subscriptions(({ action }) => [
  // @ts-expect-error A subscription sends one of this controller's messages.
  Subscription.make("foreign", 0, () => Stream.succeed({ _tag: "missing" as const })),
  // @ts-expect-error The message carries a number.
  Subscription.make("payload", 0, () => Stream.succeed({ _tag: "tick" as const, by: "one" })),
  Subscription.make("fine", 0, () => Stream.succeed(action.tick({ by: 1 }))),
])
clock.subscriptions(({ state, props, action }) => [
  // @ts-expect-error The model has no such field.
  state.paused && null,
  // @ts-expect-error The feature has no such prop.
  props.speed && null,
  // @ts-expect-error The controller has no such action.
  HtmlSubscription.onDocument("keydown", () => action.stop()),
  // @ts-expect-error The action takes its payload.
  HtmlSubscription.onDocument("keydown", () => action.tick()),
])

// The requirement reaches the component, next to what its commands need.
const Needy = component({ name: "Needy", controller: needy, view: () => () => null })
export type ComponentRequiresFiles = Assert<
  Equal<Component.Requirements<typeof Needy>, FileSystem.FileSystem>
>
export type ClockRequiresNothing = Assert<Equal<Component.Requirements<typeof Clock>, never>>
