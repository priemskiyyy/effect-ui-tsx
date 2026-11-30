import { Head } from "@effect/ui"
import { GetFact } from "../GetFact"
import { controller } from "../module"

export const factsController = controller()
  // The query is read with args taken from the state. Effect UI fetches, caches and re-renders.
  .queries({ fact: { query: GetFact, args: ({ state }) => ({ name: state.fruit }) } })
  // The page title follows the choice.
  .head(({ state }) => [Head.title(state.fruit)])
  .actions(({ set }) => ({ choose: set("fruit") }))
