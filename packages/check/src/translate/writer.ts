import type { Mapping } from "src/mapping/mapping"

/** The newlines in a stretch of source text, written again so lines keep their numbers. */
export function lineBreaks(text: string) {
  return "\n".repeat(text.split("\n").length - 1)
}

/**
 * Writes translated code from a source text and records where each piece came from. Source text is
 * either copied, which maps position for position, or left out or replaced, which keeps its line
 * breaks. Line N of the translation is then line N of the source.
 */
export class Writer {
  private code = ""
  private readonly mappings: Array<Mapping> = []

  constructor(readonly source: string) {}

  /** Carries the source text from `start` to `end` over as it is. */
  copy(start: number, end: number) {
    if (end <= start) {
      return
    }
    const last = this.mappings.at(-1)
    // A copy that continues the previous one in both texts extends it.
    if (
      last?._tag === "Copy" &&
      last.sourceStart + last.length === start &&
      last.generatedStart + last.length === this.code.length
    ) {
      this.mappings[this.mappings.length - 1] = { ...last, length: last.length + end - start }
    } else {
      this.mappings.push({
        _tag: "Copy",
        sourceStart: start,
        generatedStart: this.code.length,
        length: end - start,
      })
    }
    this.code += this.source.slice(start, end)
  }

  /** Writes code that comes from no particular source text. */
  write(text: string) {
    this.code += text
  }

  /** Writes `text` in place of the source text from `start` to `end`, keeping its line breaks. */
  replace(start: number, end: number, text: string) {
    this.span(start, end, () => this.write(text))
    this.skip(start, end)
  }

  /**
   * Maps what `write` writes, as a whole, to the source text from `start` to `end`. The pieces
   * `write` copies or replaces itself keep their own mappings, which are more precise.
   */
  span(start: number, end: number, write: () => void) {
    const generatedStart = this.code.length
    write()
    this.mappings.push({
      _tag: "Span",
      sourceStart: start,
      sourceLength: end - start,
      generatedStart,
      generatedLength: this.code.length - generatedStart,
    })
  }

  /** Leaves the source text from `start` to `end` out, keeping its line breaks. */
  skip(start: number, end: number) {
    this.code += lineBreaks(this.source.slice(start, end))
  }

  result() {
    return { code: this.code, mappings: this.mappings as ReadonlyArray<Mapping> }
  }
}
