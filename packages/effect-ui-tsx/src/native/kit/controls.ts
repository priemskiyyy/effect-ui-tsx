import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

type SwitchOptions = Parameters<typeof Kit.Switch<Message>>[1]

/** An on and off switch. `onToggle` receives the value the user asked for. */
export const Switch: (
  props: TagProps<"view", Omit<SwitchOptions, "props"> & Kit.SwitchProps> & { children?: never },
) => JSX.Element = kitTag(Kit.Switch, {
  tag: "view",
  options: ["onToggle"],
  props: ["checked", "disabled", "thumbColor", "trackColor", "iosBackgroundColor"],
})

/** The platform's spinner. */
export const ActivityIndicator: (
  props: TagProps<"view", Kit.ActivityIndicatorProps> & { children?: never },
) => JSX.Element = kitTag(Kit.ActivityIndicator, {
  tag: "view",
  props: ["animating", "color", "size", "hidesWhenStopped"],
})
