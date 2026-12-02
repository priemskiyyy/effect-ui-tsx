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

// One cell of a stage's grid, and enough of them to cover the widest phone in portrait.
const cells = Array.from({ length: 24 * 16 }, (_, index) => index)

/** The dotted grid a live preview sits on, behind whatever is on the stage. */
export const Dots = (props: { p: Palette }) => (
  <view
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: "row",
      flexWrap: "wrap",
      padding: 7,
      pointerEvents: "none",
    }}
  >
    {cells.map((cell) => (
      <view
        key={cell}
        style={{ width: 18, height: 18, alignItems: "center", justifyContent: "center" }}
      >
        <view style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: props.p.dot }} />
      </view>
    ))}
  </view>
)
