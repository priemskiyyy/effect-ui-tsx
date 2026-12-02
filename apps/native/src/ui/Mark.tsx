import { font, type Palette } from "./theme.ts"

/** The effect-ui-tsx mark: angle brackets on a rounded square. */
export const Mark = (props: { p: Palette; size?: number }) => {
  const size = props.size ?? 28
  return (
    <view
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        borderCurve: "continuous",
        backgroundColor: props.p.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <text
        style={{
          fontFamily: font.mono,
          color: props.p.primaryFg,
          fontSize: size * 0.42,
          fontWeight: "700",
        }}
      >
        {"<>"}
      </text>
    </view>
  )
}
