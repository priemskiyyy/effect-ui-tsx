import { Subscription } from "@effect/ui"
import { HtmlSubscription } from "@effect/ui/html"
import { Schema, Stream } from "effect"
import { controller } from "../module"

export const clockController = controller()
  .props({ interval: Schema.Number })
  .actions(({ on, set, reset }) => ({
    tick: on({}, (state) => ({ ...state, ticks: state.ticks + 1 })),
    setRunning: set("running"),
    restart: reset("ticks"),
  }))
  .subscriptions(({ state, props, action }) => [
    // The stream runs only while the clock does. The interval is its key, so a new one restarts it.
    state.running &&
      Subscription.make("tick", props.interval, () =>
        Stream.tick(props.interval).pipe(Stream.map(() => action.tick())),
      ),
    // Escape stops the clock from anywhere on the page.
    HtmlSubscription.onDocument("keydown", ({ key }) =>
      key === "Escape" ? action.setRunning(false) : undefined,
    ),
  ])
