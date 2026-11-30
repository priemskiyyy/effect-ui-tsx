import { Match } from "effect"
import type { View } from "../module"

export const SearchView: View = ({ state, action }) => (
  <div class="search">
    <label>
      Search the catalog
      <input
        type="search"
        value={state.query}
        placeholder="Try “berry” or “ap”"
        onInput={({ value }) => (value.trim() ? action.search({ query: value }) : action.cancel())}
      />
    </label>
    <button
      type="button"
      disabled={state.request._tag !== "Loading"}
      onClick={() => action.cancel()}
    >
      Cancel search
    </button>
    <div
      role="status"
      class={["results", state.request._tag === "Failed" && "failed"]}
      aria-busy={state.request._tag === "Loading"}
    >
      {Match.value(state.request).pipe(
        Match.tag("Idle", () => "Enter a search term."),
        Match.tag("Loading", () => "Searching…"),
        Match.tag("Ready", ({ results }) =>
          results.length ? (
            <ul>
              {results.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          ) : (
            "No matches."
          ),
        ),
        Match.tag("Failed", ({ reason }) => reason),
        Match.exhaustive,
      )}
    </div>
  </div>
)
