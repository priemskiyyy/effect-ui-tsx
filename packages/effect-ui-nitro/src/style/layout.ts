import { numberOr, oneOf, type Style } from "./values.ts"

// The layout a style asks for, resolved as React Native resolves it: an edge's own value wins over
// its axis, and its axis over the value for every edge.

/** A length as the layout engine takes it: points, a percentage, or NaN for auto. */
export interface Length {
  readonly value: number
  readonly percent: boolean
}

export const auto: Length = { value: Number.NaN, percent: false }
const zero: Length = { value: 0, percent: false }

/** Four edges: left, right, top and bottom. */
export type Edges = readonly [Length, Length, Length, Length]

const directions = ["row", "row-reverse", "column", "column-reverse"] as const
const wraps = ["nowrap", "wrap", "wrap-reverse"] as const
const justifications = [
  "flex-start",
  "center",
  "flex-end",
  "space-between",
  "space-around",
  "space-evenly",
] as const
const alignments = ["auto", "stretch", "flex-start", "flex-end", "center", "baseline"] as const
const positions = ["absolute", "relative", "static"] as const
const overflows = ["visible", "hidden", "scroll"] as const

export interface Layout {
  readonly width: Length
  readonly height: Length
  readonly minWidth: Length
  readonly maxWidth: Length
  readonly minHeight: Length
  readonly maxHeight: Length
  readonly aspectRatio: number
  readonly flexGrow: number
  readonly flexShrink: number
  readonly flexBasis: number
  readonly flexDirection: (typeof directions)[number]
  readonly flexWrap: (typeof wraps)[number]
  readonly justifyContent: (typeof justifications)[number]
  readonly alignItems: (typeof alignments)[number]
  readonly alignSelf: (typeof alignments)[number]
  readonly position: (typeof positions)[number]
  readonly overflow: (typeof overflows)[number]
  readonly rowGap: Length
  readonly columnGap: Length
  readonly inset: Edges
  readonly margin: Edges
  readonly padding: Edges
  readonly border: readonly [number, number, number, number]
  readonly hidden: boolean
}

/** A length from a style value: a number of points, a percentage such as "50%", or auto. */
export function length(value: unknown, fallback: Length = auto): Length {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { value, percent: false }
  }
  if (typeof value === "string" && /^-?[\d.]+%$/.test(value)) {
    return { value: Number(value.slice(0, -1)), percent: true }
  }
  if (value === "auto") {
    return auto
  }
  return fallback
}

// The value for one edge: its own, else its axis's, else every edge's.
function edge(style: Style, name: string, side: string, axis: string, fallback: Length): Length {
  for (const key of [`${name}${side}`, `${name}${axis}`, name]) {
    if (style[key] !== undefined) {
      return length(style[key], fallback)
    }
  }
  return fallback
}

// A margin's or padding's edges. Start and End are Left and Right: the app runs left to right.
function edges(style: Style, name: "margin" | "padding", fallback: Length): Edges {
  const start = style[`${name}Start`]
  const end = style[`${name}End`]
  return [
    start === undefined
      ? edge(style, name, "Left", "Horizontal", fallback)
      : length(start, fallback),
    end === undefined ? edge(style, name, "Right", "Horizontal", fallback) : length(end, fallback),
    edge(style, name, "Top", "Vertical", fallback),
    edge(style, name, "Bottom", "Vertical", fallback),
  ]
}

// A positioned element's offsets, which have no prefix. A static element ignores them.
function offsets(style: Style, position: Layout["position"]): Edges {
  if (position === "static") {
    return [auto, auto, auto, auto]
  }
  return [
    length(style["left"] ?? style["start"]),
    length(style["right"] ?? style["end"]),
    length(style["top"]),
    length(style["bottom"]),
  ]
}

// flex as React Native reads it: a positive flex grows from a basis of 0, a negative one shrinks.
function flexOf(style: Style) {
  const flex = numberOr(style["flex"], 0)
  return {
    flexGrow: numberOr(style["flexGrow"], flex > 0 ? flex : 0),
    flexShrink: numberOr(style["flexShrink"], flex < 0 ? -flex : 0),
    flexBasis: numberOr(style["flexBasis"], flex > 0 ? 0 : Number.NaN),
  }
}

/** The layout `style` asks for. `scroll` lays out a scroll view, which clips and scrolls. */
export function layoutOf(style: Style, scroll = false): Layout {
  const gap = length(style["gap"], zero)
  const position = oneOf(style["position"], positions, "relative")
  const borderWidth = numberOr(style["borderWidth"], 0)
  return {
    width: length(style["width"]),
    height: length(style["height"]),
    minWidth: length(style["minWidth"]),
    maxWidth: length(style["maxWidth"]),
    minHeight: length(style["minHeight"]),
    maxHeight: length(style["maxHeight"]),
    aspectRatio: numberOr(style["aspectRatio"], Number.NaN),
    ...flexOf(style),
    flexDirection: oneOf(style["flexDirection"], directions, "column"),
    flexWrap: oneOf(style["flexWrap"], wraps, "nowrap"),
    justifyContent: oneOf(style["justifyContent"], justifications, "flex-start"),
    alignItems: oneOf(style["alignItems"], alignments, "stretch"),
    alignSelf: oneOf(style["alignSelf"], alignments, "auto"),
    position,
    overflow: scroll ? "scroll" : oneOf(style["overflow"], overflows, "visible"),
    rowGap: length(style["rowGap"], gap),
    columnGap: length(style["columnGap"], gap),
    inset: offsets(style, position),
    margin: edges(style, "margin", zero),
    padding: edges(style, "padding", zero),
    border: [
      numberOr(style["borderLeftWidth"], borderWidth),
      numberOr(style["borderRightWidth"], borderWidth),
      numberOr(style["borderTopWidth"], borderWidth),
      numberOr(style["borderBottomWidth"], borderWidth),
    ],
    hidden: style["display"] === "none",
  }
}

/** `layout` with `insets` added to its padding, as a safe area keeps clear of the notch. */
export function padded(
  layout: Layout,
  insets: {
    readonly top: number
    readonly right: number
    readonly bottom: number
    readonly left: number
  },
): Layout {
  const [left, right, top, bottom] = layout.padding
  // Points add to points. A percentage can't take points, so on a side with an inset the inset is
  // its padding: the content stays clear of the notch, which is what a safe area is for.
  const pad = (side: Length, inset: number): Length => {
    if (!side.percent) {
      return { ...side, value: side.value + inset }
    }
    return inset === 0 ? side : { value: inset, percent: false }
  }
  return {
    ...layout,
    padding: [
      pad(left, insets.left),
      pad(right, insets.right),
      pad(top, insets.top),
      pad(bottom, insets.bottom),
    ],
  }
}

/** `layout` laid out in a row, as a horizontal scroll lays out its content. */
export const inRow = (layout: Layout): Layout => ({ ...layout, flexDirection: "row" })
