import { AsyncResult } from "effect/reactivity"
import type { View } from "../module"
import { fruits } from "../model/model"

export const FactsView: View = ({ state, action, queries }) => (
  <div class="facts">
    <div class="segmented" role="group" aria-label="Fruit">
      {fruits.map((fruit) => (
        <button
          key={fruit}
          type="button"
          aria-pressed={fruit === state.fruit}
          disabled={fruit === state.fruit}
          onClick={action.choose(fruit)}
        >
          {fruit}
        </button>
      ))}
    </div>
    {/* A query result is initial, a success or a failure. There is no message for any of them. */}
    <p
      role="status"
      class={["fact", AsyncResult.isFailure(queries.fact) && "failed"]}
      aria-busy={AsyncResult.isWaiting(queries.fact)}
    >
      {AsyncResult.match(queries.fact, {
        onInitial: () => "Loading…",
        onFailure: () => `Nothing is known about ${state.fruit}.`,
        onSuccess: ({ value }) => value,
      })}
    </p>
  </div>
)
