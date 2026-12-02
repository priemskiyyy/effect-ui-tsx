import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { code, font, palettes, radius } from "../theme.ts"
import { Button, Window } from "../ui/chrome.tsx"

// The counter from the landing page's first example, as a native window: the count large on the
// stage, the Model it renders from, and the actions that change it.

const counterModel = model({ count: 0 })

const counterController = controller(counterModel)
  .props({ dark: Schema.Boolean })
  .actions(({ on, reset }) => ({
    increment: on({}, (state) => ({ count: state.count + 1 })),
    decrement: on({}, (state) => ({ count: Math.max(0, state.count - 1) })),
    restart: reset("count"),
  }))

const taps = (count: number) => {
  if (count === 0) {
    return "Not tapped yet"
  }
  return count === 1 ? "Tapped once" : `Tapped ${count} times`
}

// The Model as the code window shows it: `{ count: 3 }`, in the page's syntax colors.
const Readout = (props: { readonly count: number }) => (
  <view
    style={{
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: radius.control,
      backgroundColor: code.bg,
      borderWidth: 1,
      borderColor: code.border,
    }}
  >
    <text style={{ fontFamily: font.mono, fontSize: 13, color: code.comment }}>model </text>
    <text style={{ fontFamily: font.mono, fontSize: 13, color: code.fg }}>{"{ "}</text>
    <text style={{ fontFamily: font.mono, fontSize: 13, color: code.attr }}>count</text>
    <text style={{ fontFamily: font.mono, fontSize: 13, color: code.fg }}>: </text>
    <text testID="model-count" style={{ fontFamily: font.mono, fontSize: 13, color: code.number }}>
      {String(props.count)}
    </text>
    <text style={{ fontFamily: font.mono, fontSize: 13, color: code.fg }}>{" }"}</text>
  </view>
)

const CounterView: View<typeof counterController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  return (
    <Window p={p} title="counter.tsx" caption="Model · Update · View">
      <view
        style={{
          alignItems: "center",
          paddingVertical: 26,
          borderRadius: radius.card,
          borderCurve: "continuous",
          backgroundColor: p.stage,
          borderWidth: 1,
          borderColor: p.border,
          gap: 4,
        }}
      >
        <text
          testID="count"
          style={{
            fontSize: 76,
            lineHeight: 84,
            fontWeight: "700",
            fontVariant: ["tabular-nums"],
            color: p.fg,
          }}
        >
          {String(state.count)}
        </text>
        <text testID="taps" style={{ fontSize: 14, color: p.fgMuted }}>
          {taps(state.count)}
        </text>
      </view>
      <Readout count={state.count} />
      <view style={{ flexDirection: "row", gap: 10 }}>
        <Button p={p} tone="secondary" label="−" testID="decrement" onPress={action.decrement()} />
        <Button
          p={p}
          tone="primary"
          label="Increment"
          testID="increment"
          grow
          onPress={action.increment()}
        />
        <Button p={p} tone="ghost" label="Reset" testID="reset" onPress={action.restart()} />
      </view>
    </Window>
  )
}

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})
