import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

/** What a `Switch` takes beside a view's props, `onToggle` returning `Msg`. It holds nothing. */
export type SwitchOwn<Msg> = Omit<Parameters<typeof Kit.Switch<Msg>>[1], "props"> &
  Kit.SwitchProps & { readonly children?: never }
/** What an `ActivityIndicator` takes beside a view's props. It holds nothing. */
export type ActivityIndicatorOwn = Kit.ActivityIndicatorProps & { readonly children?: never }

/** An on and off switch. `onToggle` receives the value the user asked for. */
export const Switch: (props: TagProps<"view", SwitchOwn<Message>>) => JSX.Element = kitTag(
  Kit.Switch,
  {
    tag: "view",
    options: ["onToggle"],
    props: ["checked", "disabled", "thumbColor", "trackColor", "iosBackgroundColor"],
  },
)

/** The platform's spinner. */
export const ActivityIndicator: (props: TagProps<"view", ActivityIndicatorOwn>) => JSX.Element =
  kitTag(Kit.ActivityIndicator, {
    tag: "view",
    props: ["animating", "color", "size", "hidesWhenStopped"],
  })
