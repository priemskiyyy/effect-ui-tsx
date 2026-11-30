import type { View } from "../module"
import { Clock } from "../../clock/module"
import { Counter } from "../../counter"
import { FilteredList } from "../../filtered-list/module"
import { Log } from "../../log/module"
import { Panel } from "../../panel/module"
import { Preferences } from "../../preferences/module"
import { Todos } from "../../todos/module"
import { CatalogSearch, FruitFacts } from "../catalog"
import { Demo } from "./Demo"

// Every other example on one page. Each is a tag inside a panel, and the panel's own children
// fill its slot.
export const DashboardView: View = ({ state, action }) => (
  <main class={state.compact && "compact"}>
    <header>
      <p class="eyebrow">Examples</p>
      <h2>Eight examples, one page</h2>
      <p>
        Each panel holds a feature with its own state. Use them, and the message log shows every
        action they handle.
      </p>
    </header>
    <label>
      <input
        type="checkbox"
        role="switch"
        checked={state.compact}
        onInput={({ checked }) => action.setCompact(checked)}
      />{" "}
      Compact
    </label>
    <div class="grid">
      <Panel key="counter" slots={{ title: "Counter" }}>
        <Demo
          name="counter"
          note="A whole feature in one file, written without the compiler."
          uses="on · reset"
          source="counter.tsx"
        >
          <Counter />
        </Demo>
      </Panel>
      <Panel key="clock" slots={{ title: "Clock" }}>
        <Demo
          name="clock"
          note="A stream that runs only while the clock does. Esc stops it from anywhere."
          uses=".subscriptions()"
          source="clock"
        >
          <Clock interval={1000} />
        </Demo>
      </Panel>
      <Panel key="filtered-list" slots={{ title: "Filtered list" }}>
        <Demo
          name="filtered-list"
          note="A parent passes a prop to a child feature and handles the event it reports."
          uses=".props() · .events()"
          source="filtered-list"
        >
          <FilteredList />
        </Demo>
      </Panel>
      <Panel key="preferences" slots={{ title: "Preferences" }}>
        <Demo
          name="preferences"
          note="A form submits its named fields, and a checkbox reports its state."
          uses="onSubmit · fields"
          source="preferences"
        >
          <Preferences />
        </Demo>
      </Panel>
      <Panel key="todos" slots={{ title: "Todos" }}>
        <Demo
          name="todos"
          note="Keyed rows keep their nodes as the list changes, drawn by a function view."
          uses="Schema.Array · key"
          source="todos"
        >
          <Todos />
        </Demo>
      </Panel>
      <Panel key="facts" slots={{ title: "Facts" }}>
        <Demo
          name="facts"
          note="A query whose args follow the state. The page title follows it too."
          uses=".queries() · .head()"
          source="facts"
        >
          <FruitFacts fallback={() => <p>The facts are unavailable.</p>} />
        </Demo>
      </Panel>
      <Panel key="search" slots={{ title: "Search" }}>
        <Demo
          name="search"
          note="A command that replaces a stale request as you type, and cancels on demand."
          uses=".run() · Command"
          source="search"
        >
          <CatalogSearch fallback={() => <p>Search is unavailable.</p>} />
        </Demo>
      </Panel>
    </div>
    <aside>
      <Panel key="log" slots={{ title: "Message log" }}>
        <Demo
          name="log"
          note="Every update, newest first, read by a feature. The devtools in the corner read the same log."
          uses="MessageLog"
          source="log"
        >
          <Log />
        </Demo>
      </Panel>
    </aside>
  </main>
)
