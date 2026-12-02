import { Pressable } from "effect-ui-tsx/native/kit"
import { elevation } from "./elevation.ts"
import { radius, type Palette } from "./theme.ts"

/** What a press sends: a message, or a function of the press that returns one. */
export type PressHandler = Parameters<typeof Pressable>[0]["onPress"]

/** A solid primary button, or a quiet outlined one, that sinks a little while it is held. */
export const Button = (props: {
  p: Palette
  label: string
  onPress: PressHandler
  kind?: "primary" | "secondary"
  disabled?: boolean
  testID?: string
}) => {
  const { p } = props
  const primary = (props.kind ?? "primary") === "primary"
  const disabled = props.disabled === true
  return (
    <Pressable
      testID={props.testID}
      onPress={props.onPress}
      disabled={disabled}
      role="button"
      accessibilityLabel={props.label}
      style={{
        height: 44,
        paddingHorizontal: 18,
        borderRadius: radius.control,
        borderCurve: "continuous",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: primary ? p.primary : p.surface,
        borderWidth: primary ? 0 : 1,
        borderColor: p.border,
        boxShadow: primary ? elevation.raised(p) : elevation.rest(p),
        opacity: disabled ? 0.45 : 1,
      }}
      pressedStyle={{
        backgroundColor: primary ? p.primaryHover : p.muted,
        transform: [{ scale: 0.97 }],
      }}
    >
      <text
        style={{
          color: primary ? p.primaryFg : p.fg,
          fontSize: 15,
          fontWeight: "600",
          letterSpacing: -0.15,
        }}
      >
        {props.label}
      </text>
    </Pressable>
  )
}
