import type { View } from "../module"

export const PreferencesView: View = ({ state, action }) => (
  <form onSubmit={({ fields }) => action.save(fields.displayName ?? "")}>
    <label>
      Display name
      <input name="displayName" />
    </label>
    <label>
      <input
        type="checkbox"
        checked={state.subscribed}
        onInput={({ checked }) => action.subscribe(checked)}
      />{" "}
      Send updates
    </label>
    <button type="submit">Save</button>
    <p>{state.savedName}</p>
  </form>
)
