import assert from "node:assert/strict"
import { test } from "node:test"
import { borderPieces } from "../src/style/borders.ts"

test("a border the same on every edge is one frame on the border box", () => {
  const pieces = borderPieces({ borderWidth: 1, borderColor: "#e2e3e4" })
  assert.deepEqual(
    pieces.map(({ name, width, layout }) => [name, width, layout["left"], layout["bottom"]]),
    [["frame", 1, -1, -1]],
  )
})

test("an edge of its own is a hairline on that edge", () => {
  const pieces = borderPieces({ borderBottomWidth: 1, borderColor: "#e2e3e4" })
  assert.deepEqual(
    pieces.map(({ name, layout }) => [name, layout["height"], layout["bottom"]]),
    [["bottom", 1, -1]],
  )
})

test("edges of different colors each draw their own", () => {
  const pieces = borderPieces({ borderWidth: 2, borderColor: "#000", borderTopColor: "#f00" })
  assert.deepEqual(
    pieces.map(({ name }) => name),
    ["left", "right", "top", "bottom"],
  )
})

test("no width or no color draws nothing", () => {
  assert.deepEqual(borderPieces({ borderColor: "#000" }), [])
  assert.deepEqual(borderPieces({ borderWidth: 1 }), [])
})
