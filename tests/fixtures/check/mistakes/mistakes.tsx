import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx"
import { Search } from "../../../../examples/search/module"

// Each mistake below is one effect-ui-tsx-check reports, at the place it was written.
const counter = controller(model({ count: 0 })).actions(({ on }) => ({
  increment: on({}, ({ count }) => ({ count: count + 1 })),
}))
declare const counterAction: ViewProps<typeof counter>["action"]

const editor = controller(model({ text: "" })).actions(({ set }) => ({ setText: set("text") }))
const EditorView: View<typeof editor> = ({ state, action }) => (
  <div>
    <button onClick={counterAction.increment}>Another feature's action</button>
    <button onClik={action.setText("")}>A misspelled event</button>
    <input onInput={({ valeu }) => action.setText(valeu)} />
    <p>{state.text}</p>
  </div>
)
export const Editor = component({ name: "Editor", controller: editor, view: EditorView })

// A page that shows Search, mounted without its catalog.
export const Page = component({
  name: "Page",
  controller: controller(model({})).actions(() => ({})),
  view: () => <Search key="search" />,
})
declare const container: Element
Effect.runFork(Layer.launch(BrowserHost.mount(Page, {}, container)))
