import { font, Mark, type Palette } from "../ui/index.ts"

/** The mark, who made it, and which engine is drawing it. */
export const Footer = (props: { p: Palette; engine: string }) => (
  <view style={{ alignItems: "center", gap: 10, paddingTop: 8 }}>
    <Mark p={props.p} size={24} />
    <text style={{ color: props.p.fgMuted, fontSize: 13 }}>
      Built with Effect UI and effect-ui-tsx
    </text>
    <text style={{ fontFamily: font.mono, color: props.p.fgSubtle, fontSize: 11 }}>
      {props.engine}
    </text>
  </view>
)
