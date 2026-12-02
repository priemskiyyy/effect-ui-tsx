import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

/** What a `Pressable` takes beside a view's props, its handlers returning `Msg`. */
export type PressableOwn<Msg> = Omit<
  NonNullable<Parameters<typeof Kit.Pressable<Msg>>[1]>,
  "element" | "props"
> &
  Kit.PressableProps
/** What a `Link` takes beside a view's props. */
export type LinkOwn<Msg> = PressableOwn<Msg> & { readonly href: string }
const pressHandlers = [
  "onPress",
  "onPressIn",
  "onPressOut",
  "onLongPress",
  "onHoverIn",
  "onHoverOut",
]
const pressProps = [
  "disabled",
  "hitSlop",
  "pressRetentionOffset",
  "delayLongPress",
  "pressedStyle",
  "android_ripple",
  "android_disableSound",
]

/**
 * A view that reports presses the way a finger expects: `onPress` once the finger lifts inside
 * it, and `pressedStyle` while it is held.
 */
export const Pressable: (props: TagProps<"view", PressableOwn<Message>>) => JSX.Element = kitTag(
  Kit.Pressable,
  { tag: "view", options: pressHandlers, props: pressProps },
)

/** A pressable that opens `href`: a path the app's routes parse, or a URL. */
export const Link: (props: TagProps<"view", LinkOwn<Message>>) => JSX.Element = kitTag(Kit.Link, {
  tag: "view",
  options: [...pressHandlers, "href"],
  props: pressProps,
})
