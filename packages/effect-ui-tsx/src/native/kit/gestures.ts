import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

/** What a `Pan` takes beside a view's props, its handlers returning `Msg`. */
export type PanOwn<Msg> = Omit<Parameters<typeof Kit.Pan<Msg>>[1], "element" | "props"> &
  Kit.PanProps

/** A view a finger drags: `onMove` reports how far, and `onEnd` or `onCancel` how it stopped. */
export const Pan: (props: TagProps<"view", PanOwn<Message>>) => JSX.Element = kitTag(Kit.Pan, {
  tag: "view",
  options: ["onStart", "onMove", "onEnd", "onCancel"],
  props: ["threshold", "axis", "capture", "cancelable", "blockNative"],
})
