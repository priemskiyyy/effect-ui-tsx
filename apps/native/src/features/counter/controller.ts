import { Schema } from "effect"
import { controller } from "effect-ui-tsx/native"
import { counterModel } from "./model.ts"

// The landing page's counter. Its parent says which scheme to draw in, and which engine draws it.
export const counterController = controller(counterModel)
  .props({ dark: Schema.Boolean, engine: Schema.String, mono: Schema.String })
  .actions(({ on, reset }) => ({
    increment: on({}, (state) => ({ count: state.count + 1 })),
    restart: reset("count"),
  }))
