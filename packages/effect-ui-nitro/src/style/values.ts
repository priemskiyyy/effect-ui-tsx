// The values every part of a style is read from. Effect UI's native builders put React Native's
// style keys straight into an element's props, so a style here is a plain record of them.

/** A style as Effect UI's native elements carry it: React Native's keys and values. */
export type Style = Readonly<Record<string, unknown>>

/** `value` when it is a finite number, else `fallback`. */
export const numberOr = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback

/** `value` when it is a string with something in it. */
export const stringOf = (value: unknown): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined

/** `table`'s own entry for `key`, never one every object inherits, such as `constructor`. */
export const entryOf = <A>(table: Readonly<Record<string, A>>, key: unknown): A | undefined => {
  const name = String(key)
  return Object.prototype.hasOwnProperty.call(table, name) ? table[name] : undefined
}

/** A field a struct may leave out: `{ [key]: value }`, or nothing when `value` is undefined. */
export const optional = <K extends string, A>(
  key: K,
  value: A | undefined,
): { readonly [P in K]?: A } =>
  (value === undefined ? {} : { [key]: value }) as { readonly [P in K]?: A }

/** `value` when it is one of `values`, else `fallback`. */
export const oneOf = <A extends string>(value: unknown, values: ReadonlyArray<A>, fallback: A): A =>
  values.includes(value as A) ? (value as A) : fallback

/** A style list, as `pressedStyle` may be, flattened with later entries winning. */
export function flatten(style: unknown): Style {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flatten))
  }
  return typeof style === "object" && style !== null ? (style as Style) : {}
}

/** Splits CSS on the commas outside parentheses: between stops or shadows, not inside rgba(…). */
export function splitTopLevel(text: string): Array<string> {
  const parts: Array<string> = []
  let depth = 0
  let start = 0
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    depth += char === "(" ? 1 : char === ")" ? -1 : 0
    if (char === "," && depth === 0) {
      parts.push(text.slice(start, index))
      start = index + 1
    }
  }
  parts.push(text.slice(start))
  return parts.map((part) => part.trim()).filter((part) => part !== "")
}

/**
 * Whether two values a view was given are the same: numbers, strings and booleans by value, with
 * NaN equal to NaN, and arrays and plain objects field by field.
 */
export function equal(a: unknown, b: unknown): boolean {
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) {
    return true
  }
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
    return false
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => equal(item, b[index]))
    )
  }
  const left = a as Readonly<Record<string, unknown>>
  const right = b as Readonly<Record<string, unknown>>
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => key in right && equal(left[key], right[key]))
  )
}
