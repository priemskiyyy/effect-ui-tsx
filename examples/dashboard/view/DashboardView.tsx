import type { View } from "../module"
import { Clock } from "../../clock/module"
import { Counter } from "../../counter"
import { FilteredList } from "../../filtered-list/module"
import { Log } from "../../log/module"
import { Panel } from "../../panel/module"
import { Preferences } from "../../preferences/module"
import { Todos } from "../../todos/module"
import { CatalogSearch, FruitFacts } from "../catalog"

// Every other example on one page. Each is a tag inside a panel, and the panel's own children
// fill its slot.
export const DashboardView: View = ({ state, action }) => (
  <main class={state.compact && "compact"}>
    <label>
      <input
        type="checkbox"
        checked={state.compact}
        onInput={({ checked }) => action.setCompact(checked)}
      />{" "}
      Compact
    </label>
    <Panel key="counter" slots={{ title: "Counter" }}>
      <Counter />
    </Panel>
    <Panel key="clock" slots={{ title: "Clock" }}>
      <Clock interval={1000} />
    </Panel>
    <Panel key="filtered-list" slots={{ title: "Filtered list" }}>
      <FilteredList />
    </Panel>
    <Panel key="preferences" slots={{ title: "Preferences" }}>
      <Preferences />
    </Panel>
    <Panel key="todos" slots={{ title: "Todos" }}>
      <Todos />
    </Panel>
    <Panel key="facts" slots={{ title: "Facts" }}>
      <FruitFacts fallback={() => <p>The facts are unavailable.</p>} />
    </Panel>
    <Panel key="search" slots={{ title: "Search" }}>
      <CatalogSearch fallback={() => <p>Search is unavailable.</p>} />
    </Panel>
    <Panel key="log" slots={{ title: "Message log" }}>
      <Log />
    </Panel>
  </main>
)
