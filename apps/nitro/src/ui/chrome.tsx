import { Css } from "@effect/ui-native/kit"
import type * as Native from "@effect/ui-native/Native"
import type { JSX } from "effect-ui-tsx/native/jsx-runtime"
import { Pressable } from "effect-ui-tsx/native/kit"
import { font, radius, type Palette } from "../theme.ts"

// The landing page's pieces in native views: a window with its title bar, the page's buttons and
// its small mono chips.

/** The page's two shadows: a hairline under a card, and a soft fall beneath it. */
export const elevation = (p: Palette) =>
  Css.boxShadow(`0 1px 2px ${p.shadow}, 0 10px 28px -14px ${p.shadowStrong}`)

/** The headline's gradient, on a pill or a button. */
export const gradient = (p: Palette) =>
  Css.backgroundImage(`linear-gradient(120deg, ${p.gradientFrom}, ${p.gradientTo})`)

const dots = ["#ff5f57", "#febc2e", "#28c840"] as const

/** A card with a window's title bar: three dots and a mono file name. */
export const Window = (props: {
  readonly p: Palette
  readonly title: string
  readonly caption?: string
  readonly children?: JSX.ViewChild
}) => (
  <view
    style={{
      backgroundColor: props.p.surface,
      borderRadius: radius.window,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: props.p.border,
      boxShadow: elevation(props.p),
    }}
  >
    <view
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 11,
        borderBottomWidth: 1,
        borderColor: props.p.border,
      }}
    >
      {dots.map((color) => (
        <view
          key={color}
          style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }}
        />
      ))}
      <text style={{ marginLeft: 8, fontFamily: font.mono, fontSize: 12, color: props.p.fgSubtle }}>
        {props.title}
      </text>
      {props.caption === undefined ? null : (
        <text
          style={{
            marginLeft: "auto",
            fontFamily: font.mono,
            fontSize: 11,
            color: props.p.fgSubtle,
          }}
        >
          {props.caption}
        </text>
      )}
    </view>
    <view style={{ padding: 18, gap: 16 }}>{props.children}</view>
  </view>
)

type Tone = "primary" | "secondary" | "ghost"

const surfaces = (p: Palette): Record<Tone, Native.ViewStyle> => ({
  primary: { backgroundImage: gradient(p), boxShadow: elevation(p) },
  secondary: { backgroundColor: p.surface, borderWidth: 1, borderColor: p.borderStrong },
  ghost: { backgroundColor: p.muted },
})

const inks = (p: Palette): Record<Tone, string> => ({
  // White on the light scheme's deep gradient, the page's ink on the dark scheme's pale one.
  primary: p.primary === "#16171a" ? "#ffffff" : p.primaryFg,
  secondary: p.fg,
  ghost: p.fgMuted,
})

/** The page's button: a gradient for the main action, an outline or a tint for the rest. */
export const Button = (props: {
  readonly p: Palette
  readonly tone: Tone
  readonly label: string
  readonly testID?: string
  readonly grow?: boolean
  readonly onPress: Parameters<typeof Pressable>[0]["onPress"]
}) => (
  <Pressable
    testID={props.testID}
    role="button"
    accessibilityLabel={props.label}
    onPress={props.onPress}
    pressedStyle={{ opacity: 0.82, transform: [{ scale: 0.96 }] }}
    style={[
      {
        height: 46,
        paddingHorizontal: 18,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        flexGrow: props.grow === true ? 1 : 0,
      },
      surfaces(props.p)[props.tone],
    ]}
  >
    <text style={{ fontSize: 16, fontWeight: "600", color: inks(props.p)[props.tone] }}>
      {props.label}
    </text>
  </Pressable>
)

/** A small mono label in a tinted capsule, with an optional status dot. */
export const Chip = (props: {
  readonly p: Palette
  readonly label: string
  readonly dot?: string
}) => (
  <view
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.pill,
      backgroundColor: props.p.muted,
      borderWidth: 1,
      borderColor: props.p.border,
    }}
  >
    {props.dot === undefined ? null : (
      <view style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: props.dot }} />
    )}
    <text style={{ fontFamily: font.mono, fontSize: 11, color: props.p.fgMuted }}>
      {props.label}
    </text>
  </view>
)
