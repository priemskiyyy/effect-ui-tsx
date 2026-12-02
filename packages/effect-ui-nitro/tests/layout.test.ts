import assert from "node:assert/strict"
import { test } from "node:test"
import type { API, NLNodeRef } from "nitro-ui-layout"
import { applyLayout } from "../src/host/layout.ts"
import { layoutOf } from "../src/style/layout.ts"

const points = (value: number) => ({ value, percent: false })
const percent = (value: number) => ({ value, percent: true })

test("an edge's own value wins over its axis, and its axis over every edge", () => {
  const layout = layoutOf({ padding: 4, paddingHorizontal: 10, paddingLeft: 2 })
  assert.deepEqual(layout.padding, [points(2), points(10), points(4), points(4)])
})

test("offsets are plain left, right, top and bottom, and a static element ignores them", () => {
  assert.deepEqual(layoutOf({ position: "absolute", top: 0, right: 8 }).inset.slice(1, 3), [
    points(8),
    points(0),
  ])
  assert.ok(
    layoutOf({ position: "static", top: 4 }).inset.every((edge) => Number.isNaN(edge.value)),
  )
})

test("lengths are points, percentages or auto", () => {
  const layout = layoutOf({ width: "48.5%", height: 20, minWidth: "auto" })
  assert.deepEqual(layout.width, percent(48.5))
  assert.deepEqual(layout.height, points(20))
  assert.ok(Number.isNaN(layout.minWidth.value))
})

test("flex reads as React Native reads it", () => {
  assert.deepEqual(
    (({ flexGrow, flexShrink, flexBasis }) => ({ flexGrow, flexShrink, flexBasis }))(
      layoutOf({ flex: 1 }),
    ),
    { flexGrow: 1, flexShrink: 0, flexBasis: 0 },
  )
  assert.equal(layoutOf({ flex: 1, flexShrink: 1 }).flexShrink, 1)
  assert.ok(Number.isNaN(layoutOf({}).flexBasis))
})

test("gap fills both axes unless an axis has its own", () => {
  const layout = layoutOf({ gap: 12, rowGap: 4 })
  assert.deepEqual([layout.rowGap, layout.columnGap], [points(4), points(12)])
})

test("defaults are React Native's: a column that stretches, display none hides", () => {
  const layout = layoutOf({ display: "none" })
  assert.equal(layout.flexDirection, "column")
  assert.equal(layout.alignItems, "stretch")
  assert.equal(layout.hidden, true)
  assert.equal(layoutOf({}, true).overflow, "scroll")
})

// A layout engine that records each call it gets, by setter name.
function recorder() {
  const calls: Array<[string, ...Array<unknown>]> = []
  const constants = {
    NLPoint: 0,
    NLPercent: 1,
    NLColumn: 0,
    NLRow: 1,
    NLRowReverse: 2,
    NLColumnReverse: 3,
    NLNoWrap: 0,
    NLWrap: 1,
    NLWrapReverse: 2,
    NLJustifyStart: 0,
    NLJustifyCenter: 1,
    NLJustifyEnd: 2,
    NLJustifySpaceBetween: 3,
    NLJustifySpaceAround: 4,
    NLJustifySpaceEvenly: 5,
    NLAlignAuto: 0,
    NLAlignStretch: 1,
    NLAlignStart: 2,
    NLAlignEnd: 3,
    NLAlignCenter: 4,
    NLAlignBaseline: 5,
    NLAbsolute: 0,
    NLRelative: 1,
    NLStatic: 2,
    NLOverflowVisible: 0,
    NLOverflowHidden: 1,
    NLOverflowScroll: 2,
    NLLeft: 0,
    NLRight: 1,
    NLTop: 2,
    NLBottom: 3,
  }
  const api = new Proxy(constants, {
    get(target, name: string) {
      if (name in target) {
        return target[name as keyof typeof target]
      }
      return (_node: unknown, ...args: Array<unknown>) => calls.push([name, ...args])
    },
  }) as unknown as API
  return { api, calls }
}

const node = {} as NLNodeRef

test("the first apply sets every field; the next only those that changed", () => {
  const { api, calls } = recorder()
  const before = layoutOf({ width: 100, padding: 8 })
  applyLayout(api, node, before)
  assert.ok(calls.length > 20)
  calls.length = 0
  applyLayout(api, node, layoutOf({ width: "50%", padding: 8, justifyContent: "center" }), before)
  assert.deepEqual(calls, [
    ["NLSetWidth", 50, 1],
    ["NLSetJustifyContent", 1],
  ])
})

test("the same layout twice sets nothing, NaN included", () => {
  const { api, calls } = recorder()
  const layout = layoutOf({ minHeight: "auto", aspectRatio: undefined })
  applyLayout(api, node, layout, layoutOf({ minHeight: "auto" }))
  assert.deepEqual(calls, [])
})
