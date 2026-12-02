import { elevation } from "./elevation.ts"
import { radius, type Palette } from "./theme.ts"

/** A rounded label with a tag in front, as the landing page's "New" pill. */
export const Pill = (props: { p: Palette; tag: string; label: string }) => (
  <view
    style={{
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "center",
      gap: 8,
      paddingVertical: 4,
      paddingLeft: 4,
      paddingRight: 12,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: props.p.border,
      backgroundColor: props.p.surface,
      boxShadow: elevation.rest(props.p),
    }}
  >
    <view
      style={{
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: radius.pill,
        backgroundColor: props.p.accentSoft,
      }}
    >
      <text style={{ color: props.p.accent, fontSize: 12, fontWeight: "600" }}>{props.tag}</text>
    </view>
    <text style={{ color: props.p.fgMuted, fontSize: 13, fontWeight: "500" }}>{props.label}</text>
    <text style={{ color: props.p.fgSubtle, fontSize: 13 }}>→</text>
  </view>
)
