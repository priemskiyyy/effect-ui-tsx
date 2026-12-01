import { Component } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer, Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import type { JSX, RequirementsOf } from "effect-ui-tsx/jsx-runtime"
import { Counter } from "../../../../examples/counter"
import { SearchCatalog } from "../../../../examples/search/catalog"
import { Panel } from "../../../../examples/panel/module"
import { Search } from "../../../../examples/search/module"
import { Disclosure, LazyCounter } from "../../kinds"

type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

// A function view that shows a component needing a service: the need travels through what it
// returns, with nothing declared.
const SearchPanel = (props: { title: string }) => (
  <section>
    <h2>{props.title}</h2>
    <Search key="search" />
  </section>
)

const pageController = controller(
  model({ tab: "search" }, { tab: Schema.Literals(["search", "counter"]) }),
).actions(({ set }) => ({ show: set("tab") }))
const PageView: View<typeof pageController> = ({ state, action }) => (
  <main>
    <nav>
      <button type="button" onClick={action.show("search")}>
        Search
      </button>
      <button type="button" onClick={action.show("counter")}>
        Counter
      </button>
    </nav>
    {state.tab === "search" ? <SearchPanel title="Find" /> : <Counter key="counter" />}
  </main>
)
export const Page = component({ name: "Page", controller: pageController, view: PageView })

// One level further up, with the view written in place.
export const Shell = component({
  name: "Shell",
  controller: controller(model({})).actions(() => ({})),
  view: () => (
    <div>
      <Page key="page" />
    </div>
  ),
})

export const pageNeeds: Same<Component.Requirements<typeof Page>, SearchCatalog> = true
export const shellNeeds: Same<Component.Requirements<typeof Shell>, SearchCatalog> = true

// Provided once, where it is mounted, the shell needs nothing more.
const Provided = Shell.pipe(
  Component.provide([SearchCatalog.http(new URL("https://catalog.example.invalid"))]),
)
declare const container: Element
export const mounted = Effect.runFork(Layer.launch(BrowserHost.mount(Provided, {}, container)))

// A builder child's requirement counts as a tag's does.
export const built = <div>{(host) => Search(host, { key: "built" })}</div>
export const builtNeeds: Same<RequirementsOf<typeof built>, SearchCatalog> = true

// @ts-expect-error Annotated as JSX, an element needs nothing, and this one shows Search.
export const annotated: JSX.Element = <SearchPanel title="Find" />

// Content passed to a component renders with the host of the view that passes it, so what it
// requires is that view's: in a slot, as children, in a fallback, or in a headless view.
const inSlot = <Panel key="slot" slots={{ title: <Search key="search" /> }} />
export const slotNeeds: Same<RequirementsOf<typeof inSlot>, SearchCatalog> = true
const asChildren = (
  <Panel key="children" slots={{ title: "Find" }}>
    <p>Results</p>
    <Search key="search" />
  </Panel>
)
export const childrenNeeds: Same<RequirementsOf<typeof asChildren>, SearchCatalog> = true
const inFallback = <LazyCounter key="lazy" fallback={() => <Search key="search" />} />
export const fallbackNeeds: Same<RequirementsOf<typeof inFallback>, SearchCatalog> = true
const drawn = (
  <Disclosure
    key="details"
    view={(disclosure) => (
      <section>
        <button type="button" apply={disclosure.trigger}>
          Details
        </button>
        {disclosure.open && <Search key="search" />}
      </section>
    )}
  />
)
export const drawnNeeds: Same<RequirementsOf<typeof drawn>, SearchCatalog> = true
// Content that needs nothing adds nothing.
const plain = (
  <Panel key="plain" slots={{ title: "Plain" }}>
    <p>Nothing to provide</p>
  </Panel>
)
export const plainNeeds: Same<RequirementsOf<typeof plain>, never> = true
// @ts-expect-error A slot the panel does not declare.
export const undeclared = <Panel key="undeclared" slots={{ subtitle: "x" }} />

// A generic function view infers its type parameters from its props, or takes them written out.
const List = <Item,>(props: { items: ReadonlyArray<Item>; show: (item: Item) => JSX.Element }) => (
  <ul>{props.items.map(props.show)}</ul>
)
export const names = (
  <List key="names" items={["Ada"]} show={(name) => <li>{name.toUpperCase()}</li>} />
)
// @ts-expect-error The items are strings, not the numbers the type argument says.
export const counts = <List<number> items={["one"]} show={(count) => <li>{count.toFixed()}</li>} />
