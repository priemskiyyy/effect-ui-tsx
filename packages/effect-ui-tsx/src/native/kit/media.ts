import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type TagProps } from "src/native/kit/tag"

/** An image from `source`: a bundled file, or `{ uri }`. */
export const Image: (
  props: TagProps<"view", Kit.ImageOptions> & { children?: never },
) => JSX.Element = kitTag(Kit.Image, {
  tag: "view",
  options: [
    "source",
    "resizeMode",
    "blurRadius",
    "capInsets",
    "fadeDuration",
    "progressiveRenderingEnabled",
    "resizeMethod",
    "resizeMultiplier",
  ],
})
