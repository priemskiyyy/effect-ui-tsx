import { Schema } from "effect"
import { controller } from "../module"

export const filterController = controller()
  .props({ placeholder: Schema.String })
  .events({ changed: { text: Schema.String } })
  .actions(({ set, reset }) => ({
    changeText: set("text").emit("changed", ({ text }) => ({ text })),
    clear: reset("text").emit("changed", ({ text }) => ({ text })),
  }))
