/** @jsxImportSource effect-ui-tsx/native */
import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx/native"

// A feature drawn as native views: the same model and controller as on the web, with a view of
// `view`, `text`, `scroll` and `input`.
const counterModel = model({ count: 0, note: "" })
const tags = ["one", "two"]

export const counterController = controller(counterModel).actions(({ on, set }) => ({
  plus: on({}, (state) => ({ ...state, count: state.count + 1 })),
  minus: on({}, (state) => ({ ...state, count: state.count - 1 })),
  note: set("note"),
}))

const button = { padding: 12, borderWidth: 1, borderRadius: 8 } as const

// A function view, written once and used for each button.
function Button(props: {
  id: string
  label: string
  press: ViewProps<typeof counterController>["action"]["minus" | "plus"]
}) {
  return (
    <view testID={props.id} style={button} accessibilityLabel={props.label} onPress={props.press()}>
      <text>{props.label}</text>
    </view>
  )
}

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <scroll testID="screen" horizontal={false} contentContainerStyle={{ padding: 16 }}>
    <text testID="count" style={[{ fontSize: 28 }, state.count > 1 && { color: "red" }, null]}>
      {state.count}
    </text>
    <view style={{ flexDirection: "row", gap: 12 }}>
      <Button id="minus" label="Minus" press={action.minus} />
      <Button id="plus" label="Plus" press={action.plus} />
    </view>
    <input
      testID="note"
      value={state.note}
      placeholder="A note"
      onInput={(event) => action.note(event.value)}
      onSubmit={[(event) => action.note(event.value.trim()), { preventDefault: true }]}
    />
    {/* A key after a spread compiles to createElement. */}
    <text {...{ testID: "spread" }} key="spread">
      spread
    </text>
    <>
      {tags.map((tag) => (
        <text key={tag} testID={`tag-${tag}`}>
          #{tag}
        </text>
      ))}
    </>
  </scroll>
)

export const Counter = component({
  name: "NativeCounter",
  controller: counterController,
  view: CounterView,
})

// What the types refuse, checked by the typecheck of this file.
export const refused = [
  // Text goes in a text, as on the phone, where only a text view can draw it.
  // @ts-expect-error A view holds views, not bare text.
  <view>Hello</view>,
  // @ts-expect-error A key press is the web's on a view. On a phone, an input reports keyPress.
  <view onKeyDown={undefined} />,
  // @ts-expect-error An input holds its text in value, not in children.
  <input>text</input>,
  // @ts-expect-error A view's style has no fontSize: only text and input take text styles.
  <view style={{ fontSize: 12 }} />,
]
