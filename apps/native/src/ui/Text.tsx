import type { Look } from "./theme.ts"

/** A section's opening: a monospaced eyebrow, a title and a line of text. */
export const Section = (props: {
  p: Look
  eyebrow: string
  title: string
  text: string
  testID?: string
}) => (
  <view testID={props.testID} style={{ gap: 8, paddingHorizontal: 4 }}>
    <text
      style={{ fontFamily: props.p.mono, color: props.p.accent, fontSize: 11, letterSpacing: 1.2 }}
    >
      {props.eyebrow.toUpperCase()}
    </text>
    <text style={{ color: props.p.fg, fontSize: 26, fontWeight: "700", letterSpacing: -0.9 }}>
      {props.title}
    </text>
    <text style={{ color: props.p.fgMuted, fontSize: 15, lineHeight: 22 }}>{props.text}</text>
  </view>
)

/**
 * Text in the landing page's gradient. Native text draws one color per run, so each letter gets
 * its own, stepped from one end to the other. Place it inside a `text`.
 */
export const GradientText = (props: { from: string; to: string; text: string }) => {
  const letters = [...props.text]
  return (
    <>
      {letters.map((letter, index) => (
        <text style={{ color: mix(props.from, props.to, index / Math.max(1, letters.length - 1)) }}>
          {letter}
        </text>
      ))}
    </>
  )
}

// The color a share `t` of the way from one hex color to another.
function mix(from: string, to: string, t: number) {
  const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16)
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(from, at) + (channel(to, at) - channel(from, at)) * t),
  )
  return "#" + mixed.map((value) => value.toString(16).padStart(2, "0")).join("")
}
