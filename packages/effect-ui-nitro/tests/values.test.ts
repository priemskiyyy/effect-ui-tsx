import assert from "node:assert/strict"
import { test } from "node:test"
import { Last } from "../src/host/painted.ts"
import { inRow, layoutOf, padded } from "../src/style/layout.ts"
import { lookOf } from "../src/style/look.ts"
import {
  entryOf,
  equal,
  flatten,
  numberOr,
  oneOf,
  splitTopLevel,
  stringOf,
} from "../src/style/values.ts"

test("values are read with their fallbacks", () => {
  assert.equal(numberOr(4, 0), 4)
  assert.equal(numberOr(Number.NaN, 2), 2)
  assert.equal(numberOr("4", 1), 1)
  assert.equal(stringOf(""), undefined)
  assert.equal(stringOf("a"), "a")
  assert.equal(oneOf("row", ["row", "column"], "column"), "row")
  assert.equal(oneOf("grid", ["row", "column"], "column"), "column")
})

test("a style list flattens with later entries winning, skipping what isn't a style", () => {
  assert.deepEqual(flatten([{ opacity: 0.5, color: "red" }, false, [{ opacity: 1 }]]), {
    opacity: 1,
    color: "red",
  })
  assert.deepEqual(flatten(undefined), {})
})

test("CSS splits on the commas outside parentheses", () => {
  assert.deepEqual(splitTopLevel("0 1px rgba(0, 0, 0, 0.1), inset 0 2px #fff, "), [
    "0 1px rgba(0, 0, 0, 0.1)",
    "inset 0 2px #fff",
  ])
})

test("values are equal by structure, with NaN equal to NaN", () => {
  assert.equal(equal({ a: [1, { b: Number.NaN }] }, { a: [1, { b: Number.NaN }] }), true)
  assert.equal(equal({ a: 1 }, { a: 1, b: undefined }), false)
  assert.equal(equal([1, 2], [1, 2, 3]), false)
  assert.equal(equal([1], { 0: 1 }), false)
  assert.equal(equal(undefined, null), false)
})

test("a view part is set when it changes, and all of it again once forgotten", () => {
  const last = new Last<{ readonly opacity: number }>()
  const sets: Array<[number, number | undefined]> = []
  const set = (next: { opacity: number }, previous: { opacity: number } | undefined) =>
    sets.push([next.opacity, previous?.opacity])
  last.set({ opacity: 1 }, set)
  last.set({ opacity: 1 }, set)
  last.set({ opacity: 0.5 }, set)
  last.forget()
  last.set({ opacity: 0.5 }, set)
  assert.deepEqual(sets, [
    [1, undefined],
    [0.5, 1],
    [0.5, undefined],
  ])
})

test("a tiled radial gradient is part of a view's background", () => {
  const look = lookOf({
    backgroundColor: "#fff",
    backgroundImage: "radial-gradient(circle at center, #000 0px, #000 1px, transparent 1.6px)",
    backgroundSize: "18px 18px",
    backgroundRepeat: "repeat",
  })
  assert.equal(look.pattern?.tileWidth, 18)
  assert.equal(look.background, 0xffffffff)
  assert.equal(lookOf({ backgroundColor: "#fff" }).pattern, undefined)
})

test("a safe area pads its layout by the insets, and a row lays out sideways", () => {
  const layout = padded(layoutOf({ padding: 8 }), { top: 47, right: 0, bottom: 34, left: 0 })
  assert.deepEqual(
    layout.padding.map((edge) => edge.value),
    [8, 8, 55, 42],
  )
  assert.equal(inRow(layoutOf({})).flexDirection, "row")
  // A percentage can't take points, so the inset is that side's padding.
  const percent = padded(layoutOf({ paddingTop: "10%", paddingBottom: "5%" }), {
    top: 47,
    right: 0,
    bottom: 0,
    left: 0,
  })
  assert.deepEqual(percent.padding[2], { value: 47, percent: false })
  assert.deepEqual(percent.padding[3], { value: 5, percent: true })
})

test("a table is read by its own entries, never by names every object has", () => {
  const sides = { left: 1, right: 2 }
  assert.equal(entryOf(sides, "left"), 1)
  assert.equal(entryOf(sides, "constructor"), undefined)
  assert.equal(entryOf(sides, "__proto__"), undefined)
  assert.equal(entryOf(sides, undefined), undefined)
})
