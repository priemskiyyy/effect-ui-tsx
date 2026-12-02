import { Animation } from "@effect/ui-native/kit"
import type { View } from "effect-ui-tsx/native"
import { Pan } from "effect-ui-tsx/native/kit"
import {
  Button,
  Chrome,
  Dots,
  elevation,
  lookOf,
  radius,
  Window,
  type Look,
} from "../../ui/index.ts"
import type { deckController } from "./controller.ts"
import { cards, sortAt, sortedTo, type Card } from "./model.ts"

// Where a card rests on top of the deck, a little lifted while a finger holds it, and where it
// flies to when sorted. The card under it sits lower and smaller, and fades in as it is dealt.
const at = (x: number, lift: number) => ({
  opacity: 1,
  transform: [{ translateX: x }, { translateY: 0 }, { scale: lift }],
})
const behind = { opacity: 1, transform: [{ translateX: 0 }, { translateY: 14 }, { scale: 0.94 }] }
const dealt = { opacity: 0, transform: [{ translateX: 0 }, { translateY: 28 }, { scale: 0.88 }] }
const away = 480
const lifted = 1.03
const settle = Animation.spring({ stiffness: 260, damping: 22 })
const fly = Animation.timing({ duration: 240 })
const fade = Animation.timing({ duration: 160 })
const shown = (share: number) => ({ opacity: Math.min(1, Math.max(0, share)) })

// Both of an element's animation parts: the name `set` moves it by, and its targets.
const animate = (name: string, style: Animation.Style, transition: Animation.Transition) => [
  Animation.named(name),
  Animation.style(style, transition),
]

// A stamp that shows more of itself the further the card is dragged its way. On the top card it
// has a name, so the drag can fade it in with no render.
const Stamp = (props: {
  label: string
  color: string
  mono: string
  side: "left" | "right"
  name?: string | undefined
}) => (
  <view
    apply={
      props.name === undefined ? undefined : animate(props.name, shown(0), Animation.immediate)
    }
    style={{
      position: "absolute",
      top: 14,
      [props.side]: 14,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.chip,
      borderWidth: 1.5,
      borderColor: props.color,
      opacity: props.name === undefined ? 0 : undefined,
    }}
  >
    <text style={{ fontFamily: props.mono, color: props.color, fontSize: 11, fontWeight: "700" }}>
      {props.label}
    </text>
  </view>
)

const Face = (props: {
  p: Look
  card: Card
  ship?: string | undefined
  later?: string | undefined
}) => (
  <>
    <text style={{ fontFamily: props.p.mono, color: props.p.fgSubtle, fontSize: 11 }}>
      {`#${props.card.tag}`}
    </text>
    <text style={{ color: props.p.fg, fontSize: 21, fontWeight: "700", letterSpacing: -0.5 }}>
      {props.card.title}
    </text>
    <text style={{ color: props.p.fgMuted, fontSize: 14, lineHeight: 20 }}>{props.card.text}</text>
    <Stamp
      label="SHIP IT"
      mono={props.p.mono}
      color={props.p.successFill}
      side="right"
      name={props.ship}
    />
    <Stamp
      label="LATER"
      mono={props.p.mono}
      color={props.p.accent}
      side="left"
      name={props.later}
    />
  </>
)

export const DeckView: View<typeof deckController> = ({ state, props, action, id }) => {
  const p = lookOf(props.dark, props.mono)
  const names = { top: id("top"), ship: id("ship"), later: id("later") }
  // Each move shows the card and its stamps where the finger is, on the UI thread, with no render.
  const follow = (dx: number) => {
    Animation.set(names.top, at(dx, lifted))
    Animation.set(names.ship, shown(dx / sortAt))
    Animation.set(names.later, shown(-dx / sortAt))
  }
  // A card let go short of either side springs back, and its stamps fade.
  const settleBack = () => {
    Animation.set(names.top, at(0, 1), settle)
    Animation.set(names.ship, shown(0), fade)
    Animation.set(names.later, shown(0), fade)
  }
  const card = {
    position: "absolute",
    top: 26,
    left: 22,
    right: 22,
    height: 164,
    padding: 18,
    paddingTop: 44,
    gap: 6,
    borderRadius: radius.window,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: p.border,
    backgroundColor: p.surface,
  } as const
  const [first, second] = [cards[state.index], cards[state.index + 1]]
  return (
    <Window p={p} testID="deck">
      <Chrome p={p} label="Pan · spring()">
        <text style={{ color: p.fg, fontSize: 13, fontWeight: "600" }}>Gestures</text>
      </Chrome>
      <view style={{ height: 238, backgroundColor: p.stage, overflow: "hidden" }}>
        <Dots p={p} />
        {second === undefined ? null : (
          <view
            key={second.id}
            apply={Animation.style(behind, settle, dealt)}
            style={[card, { boxShadow: elevation.rest(p), pointerEvents: "none" }]}
          >
            <Face p={p} card={second} />
          </view>
        )}
        {first === undefined ? (
          <view style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 14 }}>
            <text style={{ color: p.fg, fontSize: 17, fontWeight: "600" }}>All sorted</text>
            <Button p={p} testID="deal" label="Deal again" onPress={() => action.deal()} />
          </view>
        ) : (
          <Pan
            key={first.id}
            testID="card"
            axis="x"
            onStart={() => action.held()}
            onMove={(gesture) => {
              follow(gesture.dx)
              return undefined
            }}
            onEnd={(gesture) => {
              if (sortedTo(gesture.dx, gesture.vx) === 0) {
                settleBack()
              }
              return action.released({ dx: gesture.dx, vx: gesture.vx })
            }}
            onCancel={() => {
              settleBack()
              return action.released({ dx: 0, vx: 0 })
            }}
            onAnimationEnd={() => action.landed()}
            apply={animate(
              names.top,
              at(state.leaving * away, state.held ? lifted : 1),
              state.leaving === 0 ? settle : fly,
            )}
            style={[card, { boxShadow: state.held ? elevation.floating(p) : elevation.raised(p) }]}
          >
            <Face p={p} card={first} ship={names.ship} later={names.later} />
          </Pan>
        )}
      </view>
      <view
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderTopWidth: 1,
          borderColor: p.border,
        }}
      >
        <text style={{ color: p.fgMuted, fontSize: 13 }}>Swipe right to ship, left for later</text>
        <text testID="sorted" style={{ fontFamily: p.mono, color: p.fgSubtle, fontSize: 11 }}>
          {`${state.shipped} shipped · ${state.later} later`}
        </text>
      </view>
    </Window>
  )
}
