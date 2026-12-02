import assert from "node:assert/strict"
import { test } from "node:test"
import { nativeColor } from "../src/style/color.ts"

const hex = (value: number | undefined) => value?.toString(16).padStart(8, "0")

test("hex colors become 0xRRGGBBAA, opaque unless they say otherwise", () => {
  assert.equal(hex(nativeColor("#1957d2")), "1957d2ff")
  assert.equal(hex(nativeColor("#15171c29")), "15171c29")
  assert.equal(hex(nativeColor("#fff")), "ffffffff")
  assert.equal(hex(nativeColor("#0008")), "00000088")
})

test("rgb() and rgba() take an alpha from 0 to 1", () => {
  assert.equal(hex(nativeColor("rgb(255, 0, 128)")), "ff0080ff")
  assert.equal(hex(nativeColor("rgba(0, 0, 0, 0.5)")), "00000080")
})

test("names and React Native's processed numbers are read too", () => {
  assert.equal(hex(nativeColor("transparent")), "00000000")
  assert.equal(hex(nativeColor("White")), "ffffffff")
  // React Native processes #1957d2 to 0xff1957d2: alpha first.
  assert.equal(hex(nativeColor(0xff1957d2)), "1957d2ff")
})

test("a color it can't read is none", () => {
  assert.equal(nativeColor("#12345"), undefined)
  assert.equal(nativeColor("hsl(0, 0%, 0%)"), undefined)
  assert.equal(nativeColor(undefined), undefined)
  assert.equal(nativeColor("constructor"), undefined)
})
