import type { View } from "../module"

export const FilterFieldView: View = ({ state, action, props }) => (
  <div>
    <label>
      Filter items
      <input
        type="search"
        placeholder={props.placeholder}
        value={state.text}
        onInput={({ value }) => action.changeText(value)}
      />
    </label>
    <button type="button" disabled={state.text === ""} onClick={action.clear}>
      Clear
    </button>
  </div>
)
