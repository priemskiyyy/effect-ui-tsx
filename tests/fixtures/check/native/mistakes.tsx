import { Command } from "@effect/ui"
import * as NativeApp from "@effect/ui-native/NativeApp"
import { Schema } from "effect"
import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx/native"
import { Pressable } from "effect-ui-tsx/native/kit"

// Each mistake below is one effect-ui-tsx-check reports in a native view, where it was written.
const counter = controller(model({ count: 0 })).actions(({ on }) => ({
  increment: on({}, ({ count }) => ({ count: count + 1 })),
}))
declare const counterAction: ViewProps<typeof counter>["action"]

const editor = controller(model({ text: "" })).actions(({ set }) => ({ setText: set("text") }))
const EditorView: View<typeof editor> = ({ state, action }) => (
  <view>
    <Pressable onPress={counterAction.increment}>
      <text>Another feature's action</text>
    </Pressable>
    <view onLayot={action.setText("")} />
    <input onInput={({ valeu }) => action.setText(valeu)} />
    <view>Bare text in a view</view>
    <text>{state.text}</text>
  </view>
)
export const Editor = component({ name: "Editor", controller: editor, view: EditorView })

// A Command the app must provide, and a feature that runs it.
class Save extends Command.Service<Save>()("mistakes/Save", {
  args: { text: Schema.String },
}) {}
const saver = controller(model({ text: "" })).actions(({ on }) => ({
  save: on({}, (state) => state).run((state) => Save.make({ text: state.text })),
}))
const Saver = component({
  name: "Saver",
  controller: saver,
  view: ({ action }) => (
    <Pressable onPress={action.save}>
      <text>Save</text>
    </Pressable>
  ),
})

// A page that shows Saver inside a kit tag, mounted without Save.
export const Page = component({
  name: "Page",
  controller: controller(model({})).actions(() => ({})),
  view: () => (
    <Pressable>
      <Saver key="saver" />
    </Pressable>
  ),
})
NativeApp.register(NativeApp.mount(Page, {}))

// No mistake: a callback that applies to the builder gets the builder of the tag it is on, inside
// a kit tag too.
export const Applied = () => (
  <Pressable>
    <scroll apply={(scroll) => scroll.prop("automaticallyAdjustKeyboardInsets", true)}>
      <view apply={[(view) => view.prop("collapsable", false)]} />
    </scroll>
  </Pressable>
)
