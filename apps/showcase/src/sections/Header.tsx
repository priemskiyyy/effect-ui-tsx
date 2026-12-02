import { Pressable } from "effect-ui-tsx/native/kit"
import { elevation, Mark, type Palette, type PressHandler } from "../ui/index.ts"

/** The mark and the name, and a button that turns the lights off or on. */
export const Header = (props: { p: Palette; dark: boolean; toggle: PressHandler }) => (
  <view
    style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: 8,
    }}
  >
    <view style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Mark p={props.p} />
      <text style={{ color: props.p.fg, fontSize: 17, fontWeight: "600", letterSpacing: -0.3 }}>
        effect-ui-tsx
      </text>
    </view>
    <Pressable
      testID="scheme"
      role="button"
      accessibilityLabel={props.dark ? "Use the light scheme" : "Use the dark scheme"}
      onPress={props.toggle}
      style={{
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: props.p.border,
        backgroundColor: props.p.surface,
        boxShadow: elevation.rest(props.p),
      }}
      pressedStyle={{ backgroundColor: props.p.muted, transform: [{ scale: 0.94 }] }}
    >
      <text style={{ color: props.p.fg, fontSize: 16 }}>{props.dark ? "☀︎" : "☾"}</text>
    </Pressable>
  </view>
)
