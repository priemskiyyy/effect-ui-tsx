import type { View } from "effect-ui-tsx/native"
import { Button, Chrome, Dots, font, Live, palettes, Window } from "../../ui/index.ts"
import type { counterController } from "./controller.ts"

export const CounterView: View<typeof counterController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  return (
    <Window p={p} testID="counter">
      <Chrome p={p} label={props.engine}>
        <Live p={p} />
      </Chrome>
      <view
        style={{
          height: 264,
          backgroundColor: p.stage,
          alignItems: "center",
          justifyContent: "center",
          gap: 22,
          overflow: "hidden",
        }}
      >
        <Dots p={p} />
        <view style={{ alignItems: "center" }}>
          <text
            testID="count"
            style={{
              color: p.fg,
              fontSize: 80,
              fontWeight: "700",
              letterSpacing: -4,
              fontVariant: ["tabular-nums"],
            }}
          >
            {state.count}
          </text>
          <text style={{ fontFamily: font.mono, color: p.fgSubtle, fontSize: 12 }}>
            {state.count === 1 ? "1 click" : `${state.count} clicks`}
          </text>
        </view>
        <view style={{ flexDirection: "row", gap: 10 }}>
          <Button
            p={p}
            testID="increment"
            label={`Clicked ${state.count} times`}
            onPress={action.increment}
          />
          <Button
            p={p}
            testID="restart"
            kind="secondary"
            label="Restart"
            disabled={state.count === 0}
            onPress={action.restart}
          />
        </view>
      </view>
    </Window>
  )
}
