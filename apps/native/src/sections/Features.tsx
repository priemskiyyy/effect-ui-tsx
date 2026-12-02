import { elevation, radius, Section, type Look } from "../ui/index.ts"

const features = [
  {
    glyph: "</>",
    title: "Plain TSX views",
    text: "A model, a controller and a view, as on the web. The same three functions.",
  },
  {
    glyph: "◎",
    title: "Native views, no React",
    text: "Effect UI draws each element as a real native view, with nothing in between.",
  },
  {
    glyph: "T",
    title: "Typed from the model out",
    text: "State, actions and payloads are inferred, and checked through the JSX.",
  },
  {
    glyph: "✓",
    title: "Tested on a real iPhone",
    text: "The testID a Node test reads is the one e2e taps on the simulator.",
  },
]

const Feature = (props: { p: Look; glyph: string; title: string; text: string }) => (
  <view
    style={{
      width: "48.5%",
      padding: 16,
      gap: 10,
      borderRadius: radius.card,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: props.p.border,
      backgroundColor: props.p.surface,
      boxShadow: elevation.rest(props.p),
    }}
  >
    <view
      style={{
        width: 32,
        height: 32,
        borderRadius: radius.control,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.p.accentSoft,
      }}
    >
      <text
        style={{ fontFamily: props.p.mono, color: props.p.accent, fontSize: 13, fontWeight: "700" }}
      >
        {props.glyph}
      </text>
    </view>
    <text style={{ color: props.p.fg, fontSize: 15, fontWeight: "600", letterSpacing: -0.2 }}>
      {props.title}
    </text>
    <text style={{ color: props.p.fgMuted, fontSize: 13, lineHeight: 19 }}>{props.text}</text>
  </view>
)

/** Why the showcase exists, in four cards, two to a row. */
export const Features = (props: { p: Look }) => (
  <view style={{ gap: 16 }}>
    <Section
      p={props.p}
      testID="why"
      eyebrow="Why"
      title="The web's model, a phone's views"
      text="Everything you write for effect-ui-tsx on the web works here. Only the tags change."
    />
    <view
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: 12,
      }}
    >
      {features.map((feature) => (
        <Feature key={feature.title} p={props.p} {...feature} />
      ))}
    </view>
  </view>
)
