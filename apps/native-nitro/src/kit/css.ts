// The kit's `Css` on NitroUI. On Fabric, `Css` converts CSS strings with React Native's own
// processors, which NitroUI's bundle can't hold, so here it converts them into the forms this
// app's host reads: shadows as objects, and gradients and colors as the strings it parses.

export interface BoxShadow {
  readonly offsetX: number
  readonly offsetY: number
  readonly blurRadius: number
  readonly spreadDistance: number
  readonly color: string
  readonly inset: boolean
}

// Splits on the commas between shadows, not those inside rgba(…).
function shadows(text: string): Array<string> {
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

const isLength = (token: string) => /^-?[\d.]+(px)?$/.test(token)

// One shadow, such as "0 6px 16px -8px #0003" or "inset 0 1px 0 rgba(255, 255, 255, 0.1)".
function shadow(text: string): BoxShadow {
  const tokens: ReadonlyArray<string> = text.match(/[a-z]+\([^)]*\)|\S+/gi) ?? []
  const inset = tokens.includes("inset")
  const lengths = tokens.filter(isLength).map((token) => Number.parseFloat(token))
  const color = tokens.find((token) => token !== "inset" && !isLength(token)) ?? "black"
  return {
    offsetX: lengths[0] ?? 0,
    offsetY: lengths[1] ?? 0,
    blurRadius: lengths[2] ?? 0,
    spreadDistance: lengths[3] ?? 0,
    color,
    inset,
  }
}

/** Parses a CSS `box-shadow`, or passes React Native's object form through. */
export const boxShadow = (value: string | ReadonlyArray<unknown>): ReadonlyArray<unknown> =>
  typeof value === "string" ? shadows(value).map(shadow) : value

/** A CSS `background-image`, which the host parses from its string. */
export const backgroundImage = (value: unknown): unknown => value

/** A color, which the host parses from its string. */
export const color = (value: unknown): unknown => value

const transformFunctions: Readonly<Record<string, (args: ReadonlyArray<string>) => object>> = {
  translateX: ([x]) => ({ translateX: Number.parseFloat(x ?? "0") }),
  translateY: ([y]) => ({ translateY: Number.parseFloat(y ?? "0") }),
  scale: ([s]) => ({ scale: Number.parseFloat(s ?? "1") }),
  scaleX: ([s]) => ({ scaleX: Number.parseFloat(s ?? "1") }),
  scaleY: ([s]) => ({ scaleY: Number.parseFloat(s ?? "1") }),
  rotate: ([r]) => ({ rotate: r ?? "0deg" }),
}

/** Parses a CSS `transform` of translations, scales and rotations into React Native's list. */
export const transform = (value: string): ReadonlyArray<object> =>
  [...value.matchAll(/([a-zA-Z]+)\(([^)]*)\)/g)].flatMap(([, name, args]) => {
    const make = transformFunctions[name!]
    return make === undefined ? [] : [make(args!.split(",").map((arg) => arg.trim()))]
  })

// NitroUI has no counterpart for these yet; their values pass through and the host ignores them.
export const filter = (value: unknown): unknown => value
export const transformOrigin = (value: unknown): unknown => value
export const backgroundSize = (value: unknown): unknown => value
export const backgroundPosition = (value: unknown): unknown => value
export const backgroundRepeat = (value: unknown): unknown => value
