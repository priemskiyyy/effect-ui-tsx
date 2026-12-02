import { Command } from "@effect/ui"
import { Keyboard } from "@effect/ui-native/kit"
import { Schema } from "effect"
import { controller } from "effect-ui-tsx/native"
import { keyboardModel } from "./model.ts"

export const keyboardController = controller(keyboardModel)
  .props({ dark: Schema.Boolean, mono: Schema.String })
  .actions(({ on, set }) => ({
    moved: on({ height: Schema.Number, duration: Schema.Number }, (state, keyboard) => ({
      ...state,
      ...keyboard,
    })),
    type: set("note"),
    done: on({}, (state) => state).run(() => Keyboard.Dismiss.make({}).pipe(Command.asNoop)),
  }))
  // The keyboard is a subscription: each time it moves, the feature hears where it went.
  .subscriptions(({ action }) => [
    Keyboard.onChange((keyboard) =>
      action.moved({
        height: Math.round(keyboard?.height ?? 0),
        duration: Math.round(keyboard?.duration ?? 250),
      }),
    ),
  ])
