import { Animation } from "@effect/ui-native/kit"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import type { JSX } from "effect-ui-tsx/native/jsx-runtime"
import { font, palettes, radius, type Palette } from "../theme.ts"
import { Button, gradient, Window } from "../ui/chrome.tsx"

// Two dots cross their lanes on the same message: one on a spring, one on a curve that waits a
// moment first. Each lane measures itself with onLayout, so the dots travel its whole width. On
// NitroUI each move is a UIKit animator, run natively, with no JavaScript in its frames.

const motionModel = model({ on: false, lane: 0 })

const motionController = controller(motionModel)
  .props({ dark: Schema.Boolean })
  .actions(({ on }) => ({
    toggle: on({}, (state) => ({ ...state, on: !state.on })),
    measured: on({ width: Schema.Number }, (state, { width }) => ({ ...state, lane: width })),
  }))

const dot = 30
const inset = 4

const Lane = (props: {
  readonly p: Palette
  readonly label: string
  readonly offset: number
  readonly transition: Animation.Transition
  readonly onLayout?: JSX.Elements["view"]["onLayout"]
  readonly testID: string
}) => (
  <view style={{ gap: 8 }}>
    <text style={{ fontFamily: font.mono, fontSize: 12, color: props.p.fgSubtle }}>
      {props.label}
    </text>
    <view
      onLayout={props.onLayout}
      style={{
        height: dot + inset * 2,
        padding: inset,
        borderRadius: radius.pill,
        backgroundColor: props.p.muted,
        borderWidth: 1,
        borderColor: props.p.border,
      }}
    >
      <view
        testID={props.testID}
        apply={(knob) =>
          Animation.style(knob, { transform: [{ translateX: props.offset }] }, props.transition)
        }
        style={{
          width: dot,
          height: dot,
          borderRadius: dot / 2,
          backgroundImage: gradient(props.p),
        }}
      />
    </view>
  </view>
)

const MotionView: View<typeof motionController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  // How far a dot travels: the lane's width, less its padding, border and the dot itself.
  const travel = state.on ? Math.max(0, state.lane - dot - inset * 2 - 2) : 0
  return (
    <Window p={p} title="motion.tsx" caption="Animation.style">
      <Lane
        p={p}
        label="Animation.spring()"
        offset={travel}
        transition={Animation.spring({ damping: 11 })}
        onLayout={({ layout }) => action.measured({ width: layout.width })}
        testID="spring-dot"
      />
      <Lane
        p={p}
        label="Animation.timing({ duration: 600, delay: 120 })"
        offset={travel}
        transition={Animation.timing({ duration: 600, delay: 120 })}
        testID="timing-dot"
      />
      <Button
        p={p}
        tone="secondary"
        label={state.on ? "Send them back" : "Run both"}
        testID="run-motion"
        onPress={action.toggle()}
      />
    </Window>
  )
}

export const Motion = component({ name: "Motion", controller: motionController, view: MotionView })
