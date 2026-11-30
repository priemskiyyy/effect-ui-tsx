import { Schema } from "effect"
import { controller } from "../module"

export const profileController = controller()
  .props({ name: Schema.String })
  // Reported to whoever mounts the feature. Here that is React, through the island's `onEmit`.
  .events({ saved: { name: Schema.String } })
  .init(({ name }) => ({ draft: name }))
  .actions(({ on, set }) => ({
    edit: set("draft"),
    save: on({}, (state) => state).emit("saved", ({ draft }) => ({ name: draft.trim() })),
  }))
