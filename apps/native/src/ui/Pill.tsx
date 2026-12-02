import { Pressable } from "effect-ui-tsx/native/kit"
import type { PressHandler } from "./Button.tsx"
import { elevation } from "./elevation.ts"
import { radius, type Look } from "./theme.ts"

/** A rounded label with a tag in front, as the landing page's "New" pill, that a tap opens. */
export const Pill = (props: {
  p: Look
  tag: string
  label: string
  onPress: PressHandler
  testID?: string
}) => (
  <Pressable
    testID={props.testID}
    onPress={props.onPress}
    role="button"
    accessibilityLabel={`${props.tag}: ${props.label}`}
    pressedStyle={{ backgroundColor: props.p.muted }}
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
  </Pressable>
)
