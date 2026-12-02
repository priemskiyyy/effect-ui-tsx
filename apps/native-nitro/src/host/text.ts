import type { RichTextAlign, TextRun } from "../../Modules/HostKit/src/index.ts"
import { nativeColor } from "./color.ts"

// A text element as HostKit's RichText draws it: the strings in it, and in the texts nested in
// it, as runs that each have one look. A nested text takes its parent's look and changes what its
// own style sets, as React Native's nested text does. The paragraph is the outer text's.

type Style = Readonly<Record<string, unknown>>

/** A node of a text's tree: a string, or a text with its own style and children. */
export interface TextTree {
  readonly tag: string
  readonly text: string
  readonly props: Style
  readonly first: TextTree | undefined
  readonly next: TextTree | undefined
}

/** What a RichText shows: its runs, and how the paragraph sets them. */
export interface TextContent {
  readonly runs: ReadonlyArray<TextRun>
  /** 0 keeps the fonts' own line height. */
  readonly lineHeight: number
  readonly align: RichTextAlign
  /** 0 allows any number of lines. */
  readonly numberOfLines: number
}

// The style keys a nested text takes from the texts around it.
const inherited = [
  "color",
  "fontSize",
  "fontWeight",
  "fontFamily",
  "fontStyle",
  "letterSpacing",
  "textDecorationLine",
  "fontVariant",
] as const

const pick = (style: Style): Style =>
  Object.fromEntries(inherited.flatMap((key) => (key in style ? [[key, style[key]]] : [])))

const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback

/** React Native's weights, 100 to 900 or their names, as numbers. */
export function weightOf(value: unknown): number {
  if (value === "bold") {
    return 700
  }
  const numeric = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10)
  return Number.isFinite(numeric) ? numeric : 400
}

const aligns: Readonly<Record<string, RichTextAlign>> = {
  left: "left",
  center: "center",
  right: "right",
  justify: "justify",
}

/** The run of `text` in `style`, with React Native's defaults for what it leaves out. */
export function runOf(text: string, style: Style): TextRun {
  const decoration = String(style["textDecorationLine"] ?? "none")
  const variant = style["fontVariant"]
  const family = style["fontFamily"]
  const run: TextRun = {
    text,
    color: nativeColor(style["color"]) ?? 0x000000ff,
    fontSize: number(style["fontSize"], 14),
    fontWeight: weightOf(style["fontWeight"]),
    italic: style["fontStyle"] === "italic",
    letterSpacing: number(style["letterSpacing"], 0),
    underline: decoration.includes("underline"),
    strikethrough: decoration.includes("line-through"),
    tabularNumbers: Array.isArray(variant) && variant.includes("tabular-nums"),
  }
  return typeof family === "string" ? { ...run, fontFamily: family } : run
}

const sameLook = (a: TextRun, b: TextRun) =>
  JSON.stringify({ ...a, text: "" }) === JSON.stringify({ ...b, text: "" })

/** The runs of the text `root`, whose own style is `style`, with like runs joined. */
export function runsOf(root: TextTree, style: Style): ReadonlyArray<TextRun> {
  const runs: Array<TextRun> = []
  const walk = (node: TextTree, look: Style) => {
    for (let child = node.first; child !== undefined; child = child.next) {
      if (child.tag === "#text") {
        if (child.text !== "") {
          runs.push(runOf(child.text, look))
        }
        continue
      }
      walk(child, { ...look, ...pick(child.props) })
    }
  }
  walk(root, pick(style))
  return runs.reduce<Array<TextRun>>((joined, run) => {
    const last = joined.at(-1)
    if (last !== undefined && sameLook(last, run)) {
      joined[joined.length - 1] = { ...last, text: last.text + run.text }
      return joined
    }
    joined.push(run)
    return joined
  }, [])
}

/** What the text `root` shows, with its own style `style` and its `numberOfLines`. */
export function textContentOf(root: TextTree, style: Style, numberOfLines: unknown): TextContent {
  const lineHeight = number(style["lineHeight"], 0)
  return {
    runs: runsOf(root, style),
    lineHeight: lineHeight > 0 ? lineHeight : 0,
    align: aligns[String(style["textAlign"])] ?? "auto",
    numberOfLines: Math.max(0, Math.floor(number(numberOfLines, 0))),
  }
}
