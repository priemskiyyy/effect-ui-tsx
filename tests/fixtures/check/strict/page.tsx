import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx"
import type { ActionMessage, JSX } from "effect-ui-tsx/jsx-runtime"
import { Panel } from "../../../../examples/panel/module"
import { Search } from "../../../../examples/search/module"

// Without requirements: "inferred", the checker keeps every rule of JSX and adds its own.

// A function view whose props are all optional, with a handler that may be a function. Its tag is
// read from the tag alone, or TypeScript would try every tag of the vocabulary to infer it.
const Button = (props: {
  look?: "primary" | "quiet"
  type?: "button" | "submit"
  disabled?: boolean
  label?: string
  onClick?: ActionMessage | (() => ActionMessage)
  children?: JSX.Child
}) => (
  <button type={props.type ?? "button"} aria-label={props.label} onClick={props.onClick}>
    {props.children}
  </button>
)

const counter = controller(model({ count: 0 })).actions(({ on }) => ({
  increment: on({}, ({ count }) => ({ count: count + 1 })),
}))
declare const counterAction: ViewProps<typeof counter>["action"]

const tabs = controller(model({ tab: "one" })).actions(({ set }) => ({ show: set("tab") }))
const TabsView: View<typeof tabs> = ({ action }) => (
  <nav>
    <Button onClick={() => action.show("two")}>Two</Button>
    {/* @ts-expect-error Another feature's action is not one of this feature's messages. */}
    <button onClick={counterAction.increment}>Count</button>
    {/* @ts-expect-error A handwritten object is not a message, as without the checker. */}
    <button onClick={() => ({ _tag: "show", value: "one" })}>One</button>
    {/* @ts-expect-error Search still needs its catalog. */}
    <Search key="search" />
    {/* @ts-expect-error Through the builder, as through a tag. */}
    <section>{(host) => Search(host, { key: "built" })}</section>
    {/* @ts-expect-error In a slot, as anywhere else. */}
    <Panel key="panel" slots={{ title: <Search key="search" /> }} />
    {/* @ts-expect-error A key is a string or a number. */}
    <Button key={{ id: 1 }}>Keyed</Button>
  </nav>
)

// A generic function view infers its type parameters from its props, or takes them written out.
const List = <Item,>(props: { items: ReadonlyArray<Item>; show: (item: Item) => JSX.Element }) => (
  <ul>{props.items.map(props.show)}</ul>
)
export const names = (
  <List key="names" items={["Ada"]} show={(name) => <li>{name.toUpperCase()}</li>} />
)
// @ts-expect-error The items are strings, not the numbers the type argument says.
export const counts = <List<number> items={["one"]} show={(count) => <li>{count.toFixed()}</li>} />
// A function view without props takes none.
const Divider = () => <hr />
export const divided = <Divider key="divider" />
export const Tabs = component({ name: "Tabs", controller: tabs, view: TabsView })
