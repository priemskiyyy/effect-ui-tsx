import { nativeColor } from "./color.ts"

// Borders as React Native draws them, from React Native's style: beneath the children, and with
// a width and color for each edge. A UIKit layer draws its border above its subviews and the same
// on every edge, so for a container the host draws its borders as views of their own instead
// (see apply.ts): one bordered view behind the children when every edge matches, or a hairline
// view on each edge that has a width.

type Style = Readonly<Record<string, unknown>>

/** A view that draws part of a border: its offsets from the owner's edges, and how it looks. */
export interface BorderPiece {
  readonly name: "frame" | "left" | "right" | "top" | "bottom"
  readonly layout: Style
  /** The frame's border width; an edge fills itself with its color instead. */
  readonly width: number
  readonly color: number
}

const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback

const sides = ["left", "right", "top", "bottom"] as const
const capital = { left: "Left", right: "Right", top: "Top", bottom: "Bottom" } as const

/**
 * The views that draw `style`'s border, or none without one. Each piece sits on the owner's
 * border box, which is outside its padding box by the border's width.
 */
export function borderPieces(style: Style): ReadonlyArray<BorderPiece> {
  const all = number(style["borderWidth"], 0)
  const color = style["borderColor"]
  const widths = sides.map((side) => number(style[`border${capital[side]}Width`], all))
  const colors = sides.map((side) => nativeColor(style[`border${capital[side]}Color`] ?? color))
  const [left, right, top, bottom] = widths as [number, number, number, number]
  const sameWidth = widths.every((width) => width === left)
  const sameColor = colors.every((each) => each === colors[0])
  if (widths.every((width) => width === 0)) {
    return []
  }
  if (sameWidth && sameColor) {
    const frameColor = colors[0]
    return frameColor === undefined
      ? []
      : [
          {
            name: "frame",
            layout: {
              position: "absolute",
              left: -left,
              right: -right,
              top: -top,
              bottom: -bottom,
            },
            width: left,
            color: frameColor,
          },
        ]
  }
  const edges: Record<(typeof sides)[number], Style> = {
    left: { position: "absolute", top: -top, bottom: -bottom, left: -left, width: left },
    right: { position: "absolute", top: -top, bottom: -bottom, right: -right, width: right },
    top: { position: "absolute", left: -left, right: -right, top: -top, height: top },
    bottom: { position: "absolute", left: -left, right: -right, bottom: -bottom, height: bottom },
  }
  return sides.flatMap((side, index) => {
    const width = widths[index]!
    const edgeColor = colors[index]
    return width === 0 || edgeColor === undefined
      ? []
      : [{ name: side, layout: edges[side], width: 0, color: edgeColor }]
  })
}
