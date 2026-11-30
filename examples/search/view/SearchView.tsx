import { Match } from "effect"
import type { View } from "../module"

export const SearchView: View = ({ state, action }) => (
  <div>
    <label>
      Search the catalog
      <input
        value={state.query}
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
    <p role="status">
      {Match.value(state.request).pipe(
        Match.tag("Idle", () => "Enter a search term."),
        Match.tag("Loading", () => "Searching…"),
        Match.tag("Ready", ({ results }) => (results.length ? results.join(", ") : "No matches.")),
        Match.tag("Failed", ({ reason }) => reason),
        Match.exhaustive,
      )}
    </p>
  </div>
)
