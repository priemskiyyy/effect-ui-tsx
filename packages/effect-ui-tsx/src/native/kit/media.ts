import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type TagProps } from "src/native/kit/tag"

/** What an `Image` takes beside a view's props. It holds nothing. */
export type ImageOwn = Kit.ImageOptions & { readonly children?: never }

/** An image from `source`: a bundled file, or `{ uri }`. */
export const Image: (props: TagProps<"view", ImageOwn>) => JSX.Element = kitTag(Kit.Image, {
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
