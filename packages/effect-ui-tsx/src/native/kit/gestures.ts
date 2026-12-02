import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

type PanOptions = Parameters<typeof Kit.Pan<Message>>[1]
type PanTag = Omit<PanOptions, "element" | "props"> & Kit.PanProps

/** A view a finger drags: `onMove` reports how far, and `onEnd` or `onCancel` how it stopped. */
export const Pan: (props: TagProps<"view", PanTag>) => JSX.Element = kitTag(Kit.Pan, {
  tag: "view",
  options: ["onStart", "onMove", "onEnd", "onCancel"],
  props: ["threshold", "axis", "capture", "cancelable", "blockNative"],
})
