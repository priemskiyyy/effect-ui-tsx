import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx"

// A project with no plugins in its tsconfig, which an editor extension reads through the plugin.
const counter = controller(model({ count: 0 })).actions(({ on }) => ({
  increment: on({}, ({ count }) => ({ count: count + 1 })),
}))
declare const counterAction: ViewProps<typeof counter>["action"]

const editor = controller(model({ text: "" })).actions(({ set }) => ({ setText: set("text") }))
const EditorView: View<typeof editor> = () => (
  <div>
    <button onClick={counterAction.increment}>Another feature's action</button>
  </div>
)
export const Editor = component({ name: "Editor", controller: editor, view: EditorView })
