import type { API, NLNodeRef } from "nitro-ui-layout"

// The layout a node's style asks for, resolved as React Native resolves it: an edge's own value
// wins over its axis, and its axis over the value for every edge. Then only the fields that
// changed are set on NitroUI's layout engine, Starlight.

/** A length as the layout engine takes it: points, a percentage, or NaN for auto. */
export interface Length {
  readonly value: number
  readonly percent: boolean
}

const auto: Length = { value: Number.NaN, percent: false }
const zero: Length = { value: 0, percent: false }

/** Four edges: left, right, top and bottom. */
export type Edges = readonly [Length, Length, Length, Length]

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
  readonly flexDirection: "row" | "row-reverse" | "column" | "column-reverse"
  readonly flexWrap: "nowrap" | "wrap" | "wrap-reverse"
  readonly justifyContent:
    | "flex-start"
    | "center"
    | "flex-end"
    | "space-between"
    | "space-around"
    | "space-evenly"
  readonly alignItems: Alignment
  readonly alignSelf: Alignment
  readonly position: "absolute" | "relative" | "static"
  readonly overflow: "visible" | "hidden" | "scroll"
  readonly rowGap: Length
  readonly columnGap: Length
  readonly inset: Edges
  readonly margin: Edges
  readonly padding: Edges
  readonly border: readonly [number, number, number, number]
  readonly hidden: boolean
}

type Alignment = "auto" | "stretch" | "flex-start" | "flex-end" | "center" | "baseline"

type Style = Readonly<Record<string, unknown>>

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

const oneOf = <A extends string>(value: unknown, values: ReadonlyArray<A>, fallback: A): A =>
  values.includes(value as A) ? (value as A) : fallback

// The value for one edge: its own, else its axis's, else every edge's.
function edge(style: Style, name: string, side: string, axis: string, fallback: Length): Length {
  for (const key of [`${name}${side}`, `${name}${axis}`, name]) {
    if (style[key] !== undefined) {
      return length(style[key], fallback)
    }
  }
  return fallback
}

function edges(style: Style, name: string, fallback: Length): Edges {
  // An offset's edges are plain left, right, top and bottom, with no prefix.
  if (name === "") {
    return [
      length(style["left"] ?? style["start"], fallback),
      length(style["right"] ?? style["end"], fallback),
      length(style["top"], fallback),
      length(style["bottom"], fallback),
    ]
  }
  return [
    // Start and End are Left and Right here: the app runs left to right.
    style[`${name}Start`] !== undefined
      ? length(style[`${name}Start`], fallback)
      : edge(style, name, "Left", "Horizontal", fallback),
    style[`${name}End`] !== undefined
      ? length(style[`${name}End`], fallback)
      : edge(style, name, "Right", "Horizontal", fallback),
    edge(style, name, "Top", "Vertical", fallback),
    edge(style, name, "Bottom", "Vertical", fallback),
  ]
}

const points = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback

// flex as React Native reads it: a positive flex grows from a basis of 0, a negative one shrinks.
function flexOf(style: Style) {
  const flex = points(style["flex"], 0)
  return {
    flexGrow: points(style["flexGrow"], flex > 0 ? flex : 0),
    flexShrink: points(style["flexShrink"], flex < 0 ? -flex : 0),
    flexBasis: points(style["flexBasis"], flex > 0 ? 0 : Number.NaN),
  }
}

/** The layout `style` asks for. `scroll` lays out a scroll view, which clips and scrolls. */
export function layoutOf(style: Style, scroll = false): Layout {
  const gap = length(style["gap"], zero)
  const position = oneOf(style["position"], ["absolute", "relative", "static"], "relative")
  const borderWidth = points(style["borderWidth"], 0)
  return {
    width: length(style["width"]),
    height: length(style["height"]),
    minWidth: length(style["minWidth"]),
    maxWidth: length(style["maxWidth"]),
    minHeight: length(style["minHeight"]),
    maxHeight: length(style["maxHeight"]),
    aspectRatio: points(style["aspectRatio"], Number.NaN),
    ...flexOf(style),
    flexDirection: oneOf(
      style["flexDirection"],
      ["row", "row-reverse", "column", "column-reverse"],
      "column",
    ),
    flexWrap: oneOf(style["flexWrap"], ["nowrap", "wrap", "wrap-reverse"], "nowrap"),
    justifyContent: oneOf(
      style["justifyContent"],
      ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"],
      "flex-start",
    ),
    alignItems: oneOf(
      style["alignItems"],
      ["auto", "stretch", "flex-start", "flex-end", "center", "baseline"],
      "stretch",
    ),
    alignSelf: oneOf(
      style["alignSelf"],
      ["auto", "stretch", "flex-start", "flex-end", "center", "baseline"],
      "auto",
    ),
    position,
    overflow: scroll
      ? "scroll"
      : oneOf(style["overflow"], ["visible", "hidden", "scroll"], "visible"),
    rowGap: length(style["rowGap"], gap),
    columnGap: length(style["columnGap"], gap),
    // A static element ignores its offsets.
    inset: position === "static" ? [auto, auto, auto, auto] : edges(style, "", auto),
    margin: edges(style, "margin", zero),
    padding: edges(style, "padding", zero),
    border: [
      points(style["borderLeftWidth"], borderWidth),
      points(style["borderRightWidth"], borderWidth),
      points(style["borderTopWidth"], borderWidth),
      points(style["borderBottomWidth"], borderWidth),
    ],
    hidden: style["display"] === "none",
  }
}

const sameLength = (a: Length, b: Length) =>
  a.percent === b.percent &&
  (a.value === b.value || (Number.isNaN(a.value) && Number.isNaN(b.value)))
const sameNumber = (a: number, b: number) => a === b || (Number.isNaN(a) && Number.isNaN(b))

/** Sets on `node` each field of `next` that differs from `previous`, or every field without one. */
export function applyLayout(api: API, node: NLNodeRef, next: Layout, previous?: Layout): void {
  const unit = (value: Length) => (value.percent ? api.NLPercent : api.NLPoint)
  const lengths = [
    ["width", api.NLSetWidth],
    ["height", api.NLSetHeight],
    ["minWidth", api.NLSetMinWidth],
    ["maxWidth", api.NLSetMaxWidth],
    ["minHeight", api.NLSetMinHeight],
    ["maxHeight", api.NLSetMaxHeight],
    ["rowGap", api.NLSetRowGap],
    ["columnGap", api.NLSetColumnGap],
  ] as const
  for (const [field, set] of lengths) {
    if (previous === undefined || !sameLength(previous[field], next[field])) {
      set(node, next[field].value, unit(next[field]))
    }
  }
  const numbers = [
    ["aspectRatio", api.NLSetAspectRatio],
    ["flexGrow", api.NLSetFlexGrow],
    ["flexShrink", api.NLSetFlexShrink],
    ["flexBasis", api.NLSetFlexBasis],
  ] as const
  for (const [field, set] of numbers) {
    if (previous === undefined || !sameNumber(previous[field], next[field])) {
      set(node, next[field])
    }
  }
  if (previous?.flexDirection !== next.flexDirection) {
    api.NLSetFlexDirection(node, directions(api)[next.flexDirection])
  }
  if (previous?.flexWrap !== next.flexWrap) {
    api.NLSetFlexWrap(node, wraps(api)[next.flexWrap])
  }
  if (previous?.justifyContent !== next.justifyContent) {
    api.NLSetJustifyContent(node, justifications(api)[next.justifyContent])
  }
  if (previous?.alignItems !== next.alignItems) {
    api.NLSetAlignItems(node, alignments(api)[next.alignItems])
  }
  if (previous?.alignSelf !== next.alignSelf) {
    api.NLSetAlignSelf(node, alignments(api)[next.alignSelf])
  }
  if (previous?.position !== next.position) {
    api.NLSetPositionType(node, positions(api)[next.position])
  }
  if (previous?.overflow !== next.overflow) {
    api.NLSetOverflow(node, overflows(api)[next.overflow])
  }
  const sides = [api.NLLeft, api.NLRight, api.NLTop, api.NLBottom] as const
  const edgeFields = [
    ["inset", api.NLSetInset],
    ["margin", api.NLSetMargin],
    ["padding", api.NLSetPadding],
  ] as const
  for (const [field, set] of edgeFields) {
    next[field].forEach((value, index) => {
      if (previous === undefined || !sameLength(previous[field][index]!, value)) {
        set(node, sides[index]!, value.value, unit(value))
      }
    })
  }
  next.border.forEach((width, index) => {
    if (previous === undefined || previous.border[index] !== width) {
      api.NLSetBorder(node, sides[index]!, width)
    }
  })
  if (previous === undefined ? next.hidden : previous.hidden !== next.hidden) {
    api.NLSetHidden(node, next.hidden)
  }
}

const directions = (api: API) => ({
  row: api.NLRow,
  "row-reverse": api.NLRowReverse,
  column: api.NLColumn,
  "column-reverse": api.NLColumnReverse,
})
const wraps = (api: API) => ({
  nowrap: api.NLNoWrap,
  wrap: api.NLWrap,
  "wrap-reverse": api.NLWrapReverse,
})
const justifications = (api: API) => ({
  "flex-start": api.NLJustifyStart,
  center: api.NLJustifyCenter,
  "flex-end": api.NLJustifyEnd,
  "space-between": api.NLJustifySpaceBetween,
  "space-around": api.NLJustifySpaceAround,
  "space-evenly": api.NLJustifySpaceEvenly,
})
const alignments = (api: API) => ({
  auto: api.NLAlignAuto,
  stretch: api.NLAlignStretch,
  "flex-start": api.NLAlignStart,
  "flex-end": api.NLAlignEnd,
  center: api.NLAlignCenter,
  baseline: api.NLAlignBaseline,
})
const positions = (api: API) => ({
  absolute: api.NLAbsolute,
  relative: api.NLRelative,
  static: api.NLStatic,
})
const overflows = (api: API) => ({
  visible: api.NLOverflowVisible,
  hidden: api.NLOverflowHidden,
  scroll: api.NLOverflowScroll,
})
