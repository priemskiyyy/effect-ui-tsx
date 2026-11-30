import { AsyncResult } from "effect/reactivity"
import type { View } from "../module"
import { fruits } from "../model/model"

export const FactsView: View = ({ state, action, queries }) => (
  <div>
    {fruits.map((fruit) => (
      <button
        key={fruit}
        type="button"
        disabled={fruit === state.fruit}
        onClick={action.choose(fruit)}
      >
        {fruit}
      </button>
    ))}
    {/* A query result is initial, a success or a failure. There is no message for any of them. */}
    <p role="status">
      {AsyncResult.match(queries.fact, {
        onInitial: () => "Loading…",
        onFailure: () => `Nothing is known about ${state.fruit}.`,
        onSuccess: ({ value }) => value,
      })}
    </p>
  </div>
)
