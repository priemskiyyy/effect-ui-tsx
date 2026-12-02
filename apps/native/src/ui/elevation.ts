import { Css } from "@effect/ui-native/kit"
import type { Palette } from "./theme.ts"

/** The landing page's three elevations: a hairline shadow under a soft one. */
export const elevation = {
  rest: (p: Palette) => Css.boxShadow(`0 1px 2px ${p.shadow}, 0 6px 16px -8px ${p.shadowStrong}`),
  raised: (p: Palette) =>
    Css.boxShadow(`0 1px 2px ${p.shadow}, 0 10px 32px -8px ${p.shadowStrong}`),
  floating: (p: Palette) =>
    Css.boxShadow(`0 2px 6px ${p.shadow}, 0 24px 64px -16px ${p.shadowStrong}`),
  /** The code window's, which is dark in both schemes. */
  code: () => Css.boxShadow("0 2px 6px #0000004d, 0 24px 64px -16px #00000066"),
}
