import { Schema } from "effect"
import { controller } from "effect-ui-tsx/native"
import { deckModel, sortedTo } from "./model.ts"

export const deckController = controller(deckModel)
  .props({ dark: Schema.Boolean, mono: Schema.String })
  .actions(({ on }) => ({
    held: on({}, (state) => (state.leaving === 0 ? { ...state, held: true } : state)),
    // Far enough, or a flick, sends the card off to that side. Anything less springs it back.
    released: on({ dx: Schema.Number, vx: Schema.Number }, (state, { dx, vx }) => ({
      ...state,
      held: false,
      leaving: sortedTo(dx, vx),
    })),
    // The top card's animation ended. Once a sorted card is off the stage, the next one is on top.
    landed: on({}, (state) => {
      if (state.leaving === 0) {
        return state
      }
      return {
        ...state,
        index: state.index + 1,
        leaving: 0,
        shipped: state.shipped + (state.leaving > 0 ? 1 : 0),
        later: state.later + (state.leaving < 0 ? 1 : 0),
      }
    }),
    deal: on({}, () => deckModel.initial),
  }))
