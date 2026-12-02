import { Animation } from "@effect/ui-native/kit"
import type { View } from "effect-ui-tsx/native"
import { Button, Chrome, font, palettes, radius, Window, type Palette } from "../../ui/index.ts"
import type { motionController } from "./controller.ts"

// A lane is a fixed track, so the distance is the same on every phone.
const track = 212
const ball = 26
const travel = track - ball - 8

const lanes = [
  { label: "spring()", transition: Animation.spring({ stiffness: 170, damping: 9 }) },
  { label: "timing()", transition: Animation.timing({ duration: 650 }) },
] as const

const Lane = (props: {
  p: Palette
  label: string
  out: boolean
  transition: Animation.Transition
  color: string
}) => (
  <view style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
    <text style={{ fontFamily: font.mono, color: props.p.fgMuted, fontSize: 12, width: 72 }}>
      {props.label}
    </text>
    <view
      style={{
        width: track,
        height: ball + 8,
        padding: 4,
        borderRadius: radius.pill,
        backgroundColor: props.p.muted,
        borderWidth: 1,
        borderColor: props.p.border,
      }}
    >
      <view
        apply={Animation.style(
          { transform: [{ translateX: props.out ? travel : 0 }] },
          props.transition,
        )}
        style={{
          width: ball,
          height: ball,
          borderRadius: ball / 2,
          backgroundColor: props.color,
        }}
      />
    </view>
  </view>
)

// Dots that grow one after another: the same timing, each a little later.
const Stagger = (props: { p: Palette; out: boolean }) => (
  <view style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
    <text style={{ fontFamily: font.mono, color: props.p.fgMuted, fontSize: 12, width: 72 }}>
      delay
    </text>
    <view
      style={{
        width: track,
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 6,
      }}
    >
      {[0, 1, 2, 3, 4, 5, 6].map((index) => (
        <view
          key={index}
          apply={Animation.style(
            {
              opacity: props.out ? 1 : 0.35,
              transform: [{ scale: props.out ? 1 : 0.45 }],
            },
            Animation.timing({ duration: 260, delay: index * 70 }),
          )}
          style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: props.p.gradientTo }}
        />
      ))}
    </view>
  </view>
)

export const MotionView: View<typeof motionController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  return (
    <Window p={p} testID="motion">
      <Chrome p={p} label="native driver">
        <text style={{ color: p.fg, fontSize: 13, fontWeight: "600" }}>Animation</text>
      </Chrome>
      <view
        style={{ backgroundColor: p.stage, paddingVertical: 22, alignItems: "center", gap: 16 }}
      >
        {lanes.map((lane, index) => (
          <Lane
            key={lane.label}
            p={p}
            label={lane.label}
            out={state.out}
            transition={lane.transition}
            color={index === 0 ? p.gradientFrom : p.fg}
          />
        ))}
        <Stagger p={p} out={state.out} />
        <Button
          p={p}
          testID="play"
          label={state.out ? "Play it back" : "Play"}
          onPress={() => action.play()}
        />
      </view>
    </Window>
  )
}
