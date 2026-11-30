import type { View } from "../module"

export const PreferencesView: View = ({ state, action }) => (
  <form class="preferences" onSubmit={({ fields }) => action.save(fields.displayName ?? "")}>
    <label>
      Display name
      <input name="displayName" placeholder="Ada Lovelace" autocomplete="off" />
    </label>
    <label>
      <input
        type="checkbox"
        role="switch"
        checked={state.subscribed}
        onInput={({ checked }) => action.subscribe(checked)}
      />{" "}
      Send updates
    </label>
    <div class="actions">
      <button type="submit" class="primary">
        Save
      </button>
      {state.savedName && <p class="saved">{state.savedName}</p>}
    </div>
  </form>
)
