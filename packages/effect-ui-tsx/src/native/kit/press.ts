import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

type PressableOptions = NonNullable<Parameters<typeof Kit.Pressable<Message>>[1]>
type PressableTag = Omit<PressableOptions, "element" | "props"> & Kit.PressableProps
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
export const Pressable: (props: TagProps<"view", PressableTag>) => JSX.Element = kitTag(
  Kit.Pressable,
  { tag: "view", options: pressHandlers, props: pressProps },
)

/** A pressable that opens `href`: a path the app's routes parse, or a URL. */
export const Link: (
  props: TagProps<"view", PressableTag & { readonly href: string }>,
) => JSX.Element = kitTag(Kit.Link, {
  tag: "view",
  options: [...pressHandlers, "href"],
  props: pressProps,
})
