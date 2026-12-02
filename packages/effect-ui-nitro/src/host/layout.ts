import type {
  API,
  NLAlignment,
  NLFlexDirection,
  NLFlexWrap,
  NLJustification,
  NLNodeRef,
  NLOverflow,
  NLPositionType,
} from "nitro-ui-layout"
import type { Layout, Length } from "../style/layout.ts"
import { equal } from "../style/values.ts"

// A layout, set on NitroUI's layout engine field by field: only what changed since the last one.

/** Sets on `node` each field of `next` that differs from `previous`, or every field without one. */
export function applyLayout(api: API, node: NLNodeRef, next: Layout, previous?: Layout): void {
  const changed = <K extends keyof Layout>(field: K) =>
    previous === undefined || !equal(previous[field], next[field])
  const unit = (length: Length) => (length.percent ? api.NLPercent : api.NLPoint)
  for (const [field, set] of lengths(api)) {
    if (changed(field)) {
      set(node, next[field].value, unit(next[field]))
    }
  }
  for (const [field, set] of numbers(api)) {
    if (changed(field)) {
      set(node, next[field])
    }
  }
  if (changed("flexDirection")) {
    api.NLSetFlexDirection(node, directions(api)[next.flexDirection])
  }
  if (changed("flexWrap")) {
    api.NLSetFlexWrap(node, wraps(api)[next.flexWrap])
  }
  if (changed("justifyContent")) {
    api.NLSetJustifyContent(node, justifications(api)[next.justifyContent])
  }
  if (changed("alignItems")) {
    api.NLSetAlignItems(node, alignments(api)[next.alignItems])
  }
  if (changed("alignSelf")) {
    api.NLSetAlignSelf(node, alignments(api)[next.alignSelf])
  }
  if (changed("position")) {
    api.NLSetPositionType(node, positions(api)[next.position])
  }
  if (changed("overflow")) {
    api.NLSetOverflow(node, overflows(api)[next.overflow])
  }
  const sides = [api.NLLeft, api.NLRight, api.NLTop, api.NLBottom] as const
  for (const [field, set] of edges(api)) {
    next[field].forEach((value, index) => {
      if (previous === undefined || !equal(previous[field][index], value)) {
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

const lengths = (api: API) =>
  [
    ["width", api.NLSetWidth],
    ["height", api.NLSetHeight],
    ["minWidth", api.NLSetMinWidth],
    ["maxWidth", api.NLSetMaxWidth],
    ["minHeight", api.NLSetMinHeight],
    ["maxHeight", api.NLSetMaxHeight],
    ["rowGap", api.NLSetRowGap],
    ["columnGap", api.NLSetColumnGap],
  ] as const

const numbers = (api: API) =>
  [
    ["aspectRatio", api.NLSetAspectRatio],
    ["flexGrow", api.NLSetFlexGrow],
    ["flexShrink", api.NLSetFlexShrink],
    ["flexBasis", api.NLSetFlexBasis],
  ] as const

const edges = (api: API) =>
  [
    ["inset", api.NLSetInset],
    ["margin", api.NLSetMargin],
    ["padding", api.NLSetPadding],
  ] as const

const directions = (api: API): Readonly<Record<Layout["flexDirection"], NLFlexDirection>> => ({
  row: api.NLRow,
  "row-reverse": api.NLRowReverse,
  column: api.NLColumn,
  "column-reverse": api.NLColumnReverse,
})
const wraps = (api: API): Readonly<Record<Layout["flexWrap"], NLFlexWrap>> => ({
  nowrap: api.NLNoWrap,
  wrap: api.NLWrap,
  "wrap-reverse": api.NLWrapReverse,
})
const justifications = (api: API): Readonly<Record<Layout["justifyContent"], NLJustification>> => ({
  "flex-start": api.NLJustifyStart,
  center: api.NLJustifyCenter,
  "flex-end": api.NLJustifyEnd,
  "space-between": api.NLJustifySpaceBetween,
  "space-around": api.NLJustifySpaceAround,
  "space-evenly": api.NLJustifySpaceEvenly,
})
const alignments = (api: API): Readonly<Record<Layout["alignItems"], NLAlignment>> => ({
  auto: api.NLAlignAuto,
  stretch: api.NLAlignStretch,
  "flex-start": api.NLAlignStart,
  "flex-end": api.NLAlignEnd,
  center: api.NLAlignCenter,
  baseline: api.NLAlignBaseline,
})
const positions = (api: API): Readonly<Record<Layout["position"], NLPositionType>> => ({
  absolute: api.NLAbsolute,
  relative: api.NLRelative,
  static: api.NLStatic,
})
const overflows = (api: API): Readonly<Record<Layout["overflow"], NLOverflow>> => ({
  visible: api.NLOverflowVisible,
  hidden: api.NLOverflowHidden,
  scroll: api.NLOverflowScroll,
})
