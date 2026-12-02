import { Css } from "@effect/ui-native/kit"
import type { Palette } from "./theme.ts"

/** The landing page's live marker: a green dot with a soft ring, and the word. */
export const Live = (props: { p: Palette }) => (
  <>
    <view
      style={{
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: props.p.successFill,
        boxShadow: Css.boxShadow(`0 0 0 3px ${props.p.successFill}29`),
      }}
    />
    <text style={{ color: props.p.fg, fontSize: 13, fontWeight: "500" }}>Live</text>
  </>
)

// A dot in the middle of each 18-point tile, tiled over the stage: one view, drawn by the
// platform, however big the stage is.
const tile = Css.backgroundSize("18px 18px")
const repeat = Css.backgroundRepeat("repeat")

/** The dotted grid a live preview sits on, behind whatever is on the stage. */
export const Dots = (props: { p: Palette }) => (
  <view
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      pointerEvents: "none",
      backgroundImage: Css.backgroundImage(
        `radial-gradient(circle at center, ${props.p.dot} 0px, ${props.p.dot} 1px, transparent 1.6px)`,
      ),
      backgroundSize: tile,
      backgroundRepeat: repeat,
    }}
  />
)
