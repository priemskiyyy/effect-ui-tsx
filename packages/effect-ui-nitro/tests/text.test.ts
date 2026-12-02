import assert from "node:assert/strict"
import { test } from "node:test"
import { runsOf, textContentOf, weightOf, type TextTree } from "../src/style/text.ts"

// A text tree as the host links it: each node's children, first to last.
const tree = (
  tag: string,
  props: Readonly<Record<string, unknown>>,
  children: ReadonlyArray<TextTree> = [],
  text = "",
): TextTree => {
  const linked = children.map((child) => ({ ...child }))
  linked.forEach((child, index) => {
    ;(child as { next: TextTree | undefined }).next = linked[index + 1]
  })
  return { tag, props, text, first: linked[0], next: undefined }
}
const string = (text: string) => tree("#text", {}, [], text)

test("a nested text takes its parent's look and changes what it sets", () => {
  const root = tree("text", {}, [
    string("const "),
    tree("text", { color: "#ff0000" }, [string("count")]),
    string(" = 0"),
  ])
  const runs = runsOf(root, { color: "#000000", fontFamily: "Menlo", fontSize: 12 })
  assert.deepEqual(
    runs.map((run) => [run.text, run.color.toString(16), run.fontFamily, run.fontSize]),
    [
      ["const ", "ff", "Menlo", 12],
      ["count", "ff0000ff", "Menlo", 12],
      [" = 0", "ff", "Menlo", 12],
    ],
  )
})

test("runs of the same look join, as a gradient's letters of one color would", () => {
  const root = tree("text", {}, [
    tree("text", { color: "#111111" }, [string("a")]),
    tree("text", { color: "#111111" }, [string("b")]),
    tree("text", { color: "#222222" }, [string("c")]),
  ])
  assert.deepEqual(
    runsOf(root, {}).map((run) => run.text),
    ["ab", "c"],
  )
})

test("a run reads React Native's weights, decorations and digits", () => {
  const [run] = runsOf(tree("text", {}, [string("42")]), {
    fontWeight: "600",
    textDecorationLine: "line-through",
    fontVariant: ["tabular-nums"],
    letterSpacing: -1.6,
    fontStyle: "italic",
  })
  assert.equal(run!.fontWeight, 600)
  assert.equal(run!.strikethrough, true)
  assert.equal(run!.underline, false)
  assert.equal(run!.tabularNumbers, true)
  assert.equal(run!.letterSpacing, -1.6)
  assert.equal(run!.italic, true)
  assert.equal(weightOf("bold"), 700)
  assert.equal(weightOf("normal"), 400)
  assert.equal(weightOf(undefined), 400)
})

test("the paragraph is the outer text's: its line height, alignment and lines", () => {
  const content = textContentOf(
    tree("text", {}, [string("Native apps")]),
    { lineHeight: 44, textAlign: "center", fontSize: 42 },
    2,
  )
  assert.equal(content.lineHeight, 44)
  assert.equal(content.align, "center")
  assert.equal(content.numberOfLines, 2)
  assert.equal(textContentOf(tree("text", {}), {}, undefined).align, "auto")
})
