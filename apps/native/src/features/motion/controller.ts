import { Schema } from "effect"
import { controller } from "effect-ui-tsx/native"
import { motionModel } from "./model.ts"

export const motionController = controller(motionModel)
  .props({ dark: Schema.Boolean, mono: Schema.String })
  .actions(({ on }) => ({
    play: on({}, (state) => ({ out: !state.out })),
  }))
