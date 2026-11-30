import { Subscription } from "@effect/ui"
import { Stream } from "effect"
import { recent } from "../memory"
import { controller } from "../module"

export const logController = controller()
  .actions(({ set }) => ({ show: set("lines") }))
  .subscriptions(({ action }) => [
    // Looks at the log twice a second and sends an action only when what it shows has changed.
    Subscription.make("log", 0, () =>
      Stream.tick("500 millis").pipe(
        Stream.map(() => recent(8).join("\n")),
        Stream.changes,
        Stream.map((text) => action.show(text === "" ? [] : text.split("\n"))),
      ),
    ),
  ])
