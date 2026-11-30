import { Schema } from "effect"
import { controller } from "../module"

export const counterController = controller()
  // Both props come from the React page that embeds the counter.
  .props({ owner: Schema.String, step: Schema.Number })
  .actions(({ on, reset }) => ({
    add: on({}, (state, _, props) => ({ count: state.count + props.step })),
    restart: reset("count"),
  }))
