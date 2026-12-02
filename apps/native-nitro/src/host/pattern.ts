import { nativeColor } from "./color.ts"

// A tiled CSS `radial-gradient` background, as HostKit draws it: the gradient's color stops, in
// points from the middle of each tile, and the tile's size from `backgroundSize`. React Native
// draws such a background itself; NitroUI's views have none, so the host hands HostKit the tile.

type Style = Readonly<Record<string, unknown>>

/** One tile of a repeated radial gradient. */
export interface Pattern {
  readonly tileWidth: number
  readonly tileHeight: number
  /** 0xRRGGBBAA. */
  readonly colors: ReadonlyArray<number>
  /** Each color's distance from the tile's middle, in points. */
  readonly radii: ReadonlyArray<number>
}

/** Splits `text` on the commas outside parentheses. */
export function splitTopLevel(text: string): Array<string> {
  const parts: Array<string> = []
  let depth = 0
  let start = 0
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    depth += char === "(" ? 1 : char === ")" ? -1 : 0
    if (char === "," && depth === 0) {
      parts.push(text.slice(start, index).trim())
      start = index + 1
    }
  }
  parts.push(text.slice(start).trim())
  return parts.filter((part) => part !== "")
}

const isShape = (part: string) => /^(circle|ellipse|closest-|farthest-|at\s)/.test(part)

// A stop such as "#d4d4d8 1px" or "rgba(0, 0, 0, 0.1) 0px", or "transparent 1.6px".
function stopOf(part: string): { color: number | "transparent"; radius: number } | undefined {
  const match = /^(.*?)\s+(-?[\d.]+)px$/.exec(part)
  if (match === null) {
    return undefined
  }
  const [, color, radius] = match
  if (color === "transparent") {
    return { color, radius: Number.parseFloat(radius!) }
  }
  const native = nativeColor(color)
  return native === undefined ? undefined : { color: native, radius: Number.parseFloat(radius!) }
}

// A size such as "18px 18px", "18px" or 18.
function tileOf(value: unknown): [number, number] | undefined {
  if (typeof value === "number" && value > 0) {
    return [value, value]
  }
  if (typeof value !== "string") {
    return undefined
  }
  const lengths = [...value.matchAll(/(-?[\d.]+)px/g)].map(([, length]) => Number(length))
  const [width, height = width] = lengths
  return width !== undefined && height !== undefined && width > 0 && height > 0
    ? [width, height]
    : undefined
}

/**
 * The tiled radial gradient `style` asks for, or none: a `backgroundImage` of a radial gradient
 * whose stops are in pixels, a `backgroundSize` and a repeat. A clear stop takes its neighbor's
 * color with no alpha, so the edge fades rather than darkening, as CSS blends it.
 */
export function patternOf(style: Style): Pattern | undefined {
  const image = style["backgroundImage"]
  const repeat = style["backgroundRepeat"]
  const tile = tileOf(style["backgroundSize"])
  const match = typeof image === "string" ? /^\s*radial-gradient\((.*)\)\s*$/s.exec(image) : null
  if (match === null || tile === undefined || (repeat !== undefined && repeat !== "repeat")) {
    return undefined
  }
  const stops = splitTopLevel(match[1]!)
    .filter((part) => !isShape(part))
    .map(stopOf)
  if (stops.length === 0 || stops.some((stop) => stop === undefined)) {
    return undefined
  }
  const known = stops as ReadonlyArray<{ color: number | "transparent"; radius: number }>
  const solid = (index: number): number => {
    const near = [...known.slice(0, index).reverse(), ...known.slice(index + 1)].find(
      (stop) => stop.color !== "transparent",
    )
    return near === undefined ? 0 : (near.color as number) & 0xffffff00
  }
  return {
    tileWidth: tile[0],
    tileHeight: tile[1],
    colors: known.map((stop, index) =>
      stop.color === "transparent" ? solid(index) >>> 0 : stop.color,
    ),
    radii: known.map((stop) => stop.radius),
  }
}
