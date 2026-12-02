import type { JSX } from "effect-ui-tsx/native/jsx-runtime"
import { elevation } from "./elevation.ts"
import { radius, type Look } from "./theme.ts"

/** A window: a surface with a border, the landing page's corner and its floating elevation. */
export const Window = (props: { p: Look; children?: JSX.ViewChild; testID?: string }) => (
  <view
    testID={props.testID}
    style={{
      borderRadius: radius.window,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: props.p.border,
      backgroundColor: props.p.surface,
      boxShadow: elevation.floating(props.p),
    }}
  >
    {/* The shadow needs the outer view unclipped, and the corners need the inner one clipped. */}
    <view style={{ borderRadius: radius.window, borderCurve: "continuous", overflow: "hidden" }}>
      {props.children}
    </view>
  </view>
)

/** A window's title bar: what is on its left, and a monospaced label on its right. */
export const Chrome = (props: { p: Look; children?: JSX.ViewChild; label: string }) => (
  <view
    style={{
      height: 44,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderColor: props.p.border,
    }}
  >
    <view style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>{props.children}</view>
    <text style={{ fontFamily: props.p.mono, color: props.p.fgSubtle, fontSize: 11 }}>
      {props.label}
    </text>
  </view>
)
