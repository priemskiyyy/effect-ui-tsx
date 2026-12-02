import { GradientText, Pill, type Look, type PressHandler } from "../ui/index.ts"

/** The landing page's opening: the pill, the headline with its gradient, and the lede. */
export const Hero = (props: { p: Look; onNews: PressHandler }) => (
  <view style={{ alignItems: "center", gap: 18, paddingTop: 20 }}>
    <Pill
      p={props.p}
      tag="New"
      label="Effect UI, now native"
      onPress={props.onNews}
      testID="news"
    />
    <text
      testID="headline"
      style={{
        color: props.p.fg,
        fontSize: 42,
        lineHeight: 44,
        fontWeight: "700",
        letterSpacing: -1.9,
        textAlign: "center",
      }}
    >
      {"Native apps,\nwritten as "}
      <GradientText from={props.p.gradientFrom} to={props.p.gradientTo} text="plain TSX" />.
    </text>
    <text
      style={{
        color: props.p.fgMuted,
        fontSize: 17,
        lineHeight: 26,
        textAlign: "center",
        paddingHorizontal: 6,
      }}
    >
      A model for the state, a controller for everything that can happen, and a view that is just
      TSX. Effect UI draws it as real native views.
    </text>
  </view>
)
