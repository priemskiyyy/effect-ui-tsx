import type { View } from "../module"
import { FilterField } from "../../filter-field/module"
import { fruit } from "../model/model"

export const FilteredListView: View = ({ state, action }) => (
  <div>
    {/* A component is a tag. Its props go in, and each event it reports comes back as on…. */}
    <FilterField
      key="filter"
      placeholder="Type a fruit"
      onChanged={({ text }) => action.filter(text)}
    />
    <ul>
      {fruit
        .filter((name) => name.toLowerCase().includes(state.filter.toLowerCase()))
        .map((name) => (
          <li key={name}>{name}</li>
        ))}
    </ul>
  </div>
)
