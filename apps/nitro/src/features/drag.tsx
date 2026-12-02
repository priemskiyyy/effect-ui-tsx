import { Animation } from "@effect/ui-native/kit"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { Pan } from "effect-ui-tsx/native/kit"
import { font, palettes, radius } from "../theme.ts"
import { elevation, gradient, Window } from "../ui/chrome.tsx"

// A card a finger drags. The kit's Pan reports how far it moved; the card follows at once, and
// springs home when the finger lifts. On NitroUI the pan is a UIPanGestureRecognizer, and the
// spring is a UIKit spring animator.

const dragModel = model({ dx: 0, dy: 0, dragging: false })

const dragController = controller(dragModel)
  .props({ dark: Schema.Boolean })
  .actions(({ on }) => ({
    moved: on({ dx: Schema.Number, dy: Schema.Number }, (_, { dx, dy }) => ({
      dx,
      dy,
      dragging: true,
    })),
    released: on({}, () => ({ dx: 0, dy: 0, dragging: false })),
  }))

const signed = (value: number) => `${value < 0 ? "−" : "+"}${Math.abs(Math.round(value))}`

const Reading = (props: {
  readonly label: string
  readonly value: string
  readonly color: string
}) => (
  <view style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
    <text style={{ fontFamily: font.mono, fontSize: 12, color: props.color, opacity: 0.7 }}>
      {props.label}
    </text>
    <text
      style={{
        fontFamily: font.mono,
        fontSize: 15,
        fontWeight: "600",
        fontVariant: ["tabular-nums"],
        color: props.color,
      }}
    >
      {props.value}
    </text>
  </view>
)

const DragView: View<typeof dragController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  return (
    <Window p={p} title="pan.tsx" caption="Pan · Animation.spring">
      <view
        style={{
          height: 210,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius.card,
          borderCurve: "continuous",
          backgroundColor: p.stage,
          borderWidth: 1,
          borderColor: p.border,
        }}
      >
        <Pan
          testID="drag-card"
          onMove={(move) => action.moved({ dx: move.dx, dy: move.dy })}
          onEnd={action.released()}
          onCancel={action.released()}
          apply={(card) =>
            Animation.style(
              card,
              {
                transform: [
                  { translateX: state.dx },
                  { translateY: state.dy },
                  { scale: state.dragging ? 1.04 : 1 },
                ],
              },
              state.dragging ? Animation.immediate : Animation.spring({ damping: 14 }),
            )
          }
          style={{
            width: 168,
            height: 104,
            padding: 14,
            justifyContent: "space-between",
            borderRadius: radius.card,
            borderCurve: "continuous",
            backgroundImage: gradient(p),
            boxShadow: elevation(p),
          }}
        >
          <text style={{ fontSize: 13, fontWeight: "600", color: "#ffffffd9" }}>Drag me</text>
          <view style={{ flexDirection: "row", gap: 12 }}>
            <Reading label="dx" value={signed(state.dx)} color="#ffffff" />
            <Reading label="dy" value={signed(state.dy)} color="#ffffff" />
          </view>
        </Pan>
      </view>
      <text style={{ fontSize: 14, lineHeight: 20, color: p.fgMuted }}>
        {state.dragging
          ? "Following your finger, one Model update per frame."
          : "Drag the card anywhere. It springs home when you let go."}
      </text>
    </Window>
  )
}

export const Drag = component({ name: "Drag", controller: dragController, view: DragView })
