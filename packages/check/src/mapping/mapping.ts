/**
 * Where a piece of the translated code came from. A `Copy` is source text carried over as it was,
 * so each position in it maps to one in the source. A `Span` is code written in place of a stretch
 * of the source, such as the call that replaces an element, and maps as a whole to that stretch.
 */
export type Mapping =
  | {
      readonly _tag: "Copy"
      readonly sourceStart: number
      readonly generatedStart: number
      readonly length: number
    }
  | {
      readonly _tag: "Span"
      readonly sourceStart: number
      readonly sourceLength: number
      readonly generatedStart: number
      readonly generatedLength: number
    }

type Copy = Extract<Mapping, { readonly _tag: "Copy" }>
type Span = Extract<Mapping, { readonly _tag: "Span" }>

/** A range of text, by its start and length. */
export interface Range {
  readonly start: number
  readonly length: number
}

const generatedLength = (mapping: Mapping) =>
  mapping._tag === "Copy" ? mapping.length : mapping.generatedLength
const contains = (mapping: Mapping, position: number) =>
  position >= mapping.generatedStart && position < mapping.generatedStart + generatedLength(mapping)

/**
 * The source range a range of the translated code came from. Copied text maps position for
 * position, cut at the end of the copy. Written code maps to the stretch it replaced, the
 * innermost first. Code that replaced nothing, such as an added import, has no source.
 */
export function toSource(mappings: ReadonlyArray<Mapping>, range: Range): Range | undefined {
  const containing = mappings.filter((mapping) => contains(mapping, range.start))
  const copy = containing.find((mapping): mapping is Copy => mapping._tag === "Copy")
  if (copy) {
    const offset = range.start - copy.generatedStart
    return {
      start: copy.sourceStart + offset,
      length: Math.min(range.length, copy.length - offset),
    }
  }
  const spans = containing.filter((mapping): mapping is Span => mapping._tag === "Span")
  const innermost = spans.reduce<Span | undefined>(
    (best, span) => (best && best.generatedLength <= span.generatedLength ? best : span),
    undefined,
  )
  return innermost && { start: innermost.sourceStart, length: innermost.sourceLength }
}
