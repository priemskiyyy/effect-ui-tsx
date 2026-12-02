import { nativeColor } from "./color.ts"

// How a view looks, and how a text reads, from Effect UI's native styles: React Native's names,
// resolved into what NitroUI's views take. Styles NitroUI has no counterpart for, such as
// letterSpacing, fontVariant or textDecorationLine, are left out.

type Style = Readonly<Record<string, unknown>>

/** A shadow as NitroUI's container views draw it. */
export interface Shadow {
  readonly offsetX: number
  readonly offsetY: number
  readonly blurRadius: number
  readonly spreadDistance: number
  readonly color: number
  readonly inset: boolean
}

/** A linear gradient as NitroUI's container views draw it, from `start` to `end` in unit points. */
export interface Gradient {
  readonly colors: ReadonlyArray<number>
  readonly locations: ReadonlyArray<number> | undefined
  readonly start: { readonly x: number; readonly y: number }
  readonly end: { readonly x: number; readonly y: number }
}

export interface Look {
  readonly background: number | undefined
  readonly gradient: Gradient | undefined
  readonly borderColor: number | undefined
  readonly borderWidth: number | undefined
  readonly cornerRadius: number
  readonly cornerCurve: "circular" | "continuous"
  readonly opacity: number
  readonly translate: readonly [number, number]
  readonly scale: readonly [number, number]
  readonly rotation: number
  readonly clips: boolean
  readonly shadows: ReadonlyArray<Shadow>
  readonly interactive: boolean
}

const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback

// A rotation in degrees, from a number, "45deg" or "0.5rad".
function degrees(value: unknown): number {
  if (typeof value === "number") {
    return value
  }
  if (typeof value !== "string") {
    return 0
  }
  const amount = Number.parseFloat(value)
  if (!Number.isFinite(amount)) {
    return 0
  }
  return value.endsWith("rad") ? (amount * 180) / Math.PI : amount
}

// React Native's transform list, folded into one translation, scale and rotation.
function transformOf(value: unknown) {
  let translate: [number, number] = [0, 0]
  let scale: [number, number] = [1, 1]
  let rotation = 0
  for (const step of Array.isArray(value) ? (value as ReadonlyArray<Style>) : []) {
    translate = [
      translate[0] + number(step["translateX"], 0),
      translate[1] + number(step["translateY"], 0),
    ]
    const both = number(step["scale"], 1)
    scale = [
      scale[0] * both * number(step["scaleX"], 1),
      scale[1] * both * number(step["scaleY"], 1),
    ]
    rotation += degrees(step["rotate"] ?? step["rotateZ"])
  }
  return { translate, scale, rotation } as const
}

// Effect UI's BoxShadow objects, as Css.boxShadow parses them, and React Native's iOS shadow props.
function shadowsOf(style: Style): ReadonlyArray<Shadow> {
  const list = style["boxShadow"]
  if (Array.isArray(list)) {
    return list.flatMap((shadow: Style) => {
      const color = nativeColor(shadow["color"] ?? "black")
      return color === undefined
        ? []
        : [
            {
              offsetX: number(shadow["offsetX"], 0),
              offsetY: number(shadow["offsetY"], 0),
              blurRadius: number(shadow["blurRadius"], 0),
              spreadDistance: number(shadow["spreadDistance"], 0),
              color,
              inset: shadow["inset"] === true,
            },
          ]
    })
  }
  const color = nativeColor(style["shadowColor"])
  if (color === undefined) {
    return []
  }
  const offset = (style["shadowOffset"] ?? {}) as Style
  // The color's alpha, scaled by shadowOpacity.
  const alpha = Math.round((color & 0xff) * number(style["shadowOpacity"], 1))
  return [
    {
      offsetX: number(offset["width"], 0),
      offsetY: number(offset["height"], 0),
      blurRadius: number(style["shadowRadius"], 0),
      spreadDistance: 0,
      color: ((color & 0xffffff00) | Math.max(0, Math.min(255, alpha))) >>> 0,
      inset: false,
    },
  ]
}

// Splits on the commas between a function's arguments, not those inside rgba(…).
function splitTopLevel(text: string): Array<string> {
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
  return parts
}

const sides: Readonly<Record<string, number>> = {
  "to top": 0,
  "to right": 90,
  "to bottom": 180,
  "to left": 270,
  "to top right": 45,
  "to right top": 45,
  "to bottom right": 135,
  "to right bottom": 135,
  "to bottom left": 225,
  "to left bottom": 225,
  "to top left": 315,
  "to left top": 315,
}

/**
 * The gradient of a CSS `linear-gradient(…)`, as React Native's `experimental_backgroundImage`
 * takes it: an angle or a side, then color stops with optional percentages.
 */
export function gradientOf(value: unknown): Gradient | undefined {
  if (Array.isArray(value)) {
    return processedGradient(value[0])
  }
  if (typeof value !== "string") {
    return undefined
  }
  const match = /^\s*linear-gradient\((.*)\)\s*$/i.exec(value)
  if (match === null) {
    return undefined
  }
  const parts = splitTopLevel(match[1]!)
  const head = parts[0]!.toLowerCase()
  const angle = /^-?[\d.]+deg$/.test(head) ? Number.parseFloat(head) : sides[head]
  const stops = (angle === undefined ? parts : parts.slice(1)).map((stop) => {
    const at = /\s(-?[\d.]+)%$/.exec(stop)
    return {
      color: at === null ? stop : stop.slice(0, at.index),
      position: at === null ? undefined : Number(at[1]) / 100,
    }
  })
  return linear(angle, stops)
}

// The form `Css.backgroundImage` makes on Fabric: `{ type, direction, colorStops }`.
function processedGradient(value: unknown): Gradient | undefined {
  const gradient = value as
    | {
        readonly type?: string
        readonly direction?: { readonly type: string; readonly value: number | string }
        readonly colorStops?: ReadonlyArray<{ readonly color: unknown; readonly position: unknown }>
      }
    | undefined
  if (gradient?.type !== "linear-gradient" || gradient.colorStops === undefined) {
    return undefined
  }
  const direction = gradient.direction
  const angle =
    direction?.type === "angle" ? Number(direction.value) : sides[String(direction?.value)]
  const stops = gradient.colorStops.map(({ color, position }) => ({
    color,
    position:
      typeof position === "string" && position.endsWith("%")
        ? Number.parseFloat(position) / 100
        : undefined,
  }))
  return linear(angle, stops)
}

function linear(
  angle: number | undefined,
  stops: ReadonlyArray<{ readonly color: unknown; readonly position: number | undefined }>,
): Gradient | undefined {
  const colors: Array<number> = []
  const locations: Array<number | undefined> = []
  for (const stop of stops) {
    const color = nativeColor(stop.color)
    if (color === undefined) {
      return undefined
    }
    colors.push(color)
    locations.push(stop.position)
  }
  if (colors.length < 2) {
    return undefined
  }
  // CSS angles turn clockwise from "to top"; unit points run right and down.
  const radians = ((angle ?? 180) * Math.PI) / 180
  const dx = Math.sin(radians) / 2
  const dy = -Math.cos(radians) / 2
  return {
    colors,
    locations: locations.every((location) => location !== undefined)
      ? (locations as Array<number>)
      : undefined,
    start: { x: 0.5 - dx, y: 0.5 - dy },
    end: { x: 0.5 + dx, y: 0.5 + dy },
  }
}

/** How a view with `style` looks. A scroll view always clips its content. */
export function lookOf(style: Style, scroll = false): Look {
  const { translate, scale, rotation } = transformOf(style["transform"])
  return {
    background: nativeColor(style["backgroundColor"]),
    gradient: gradientOf(style["experimental_backgroundImage"] ?? style["backgroundImage"]),
    borderColor: nativeColor(style["borderColor"]),
    borderWidth: typeof style["borderWidth"] === "number" ? style["borderWidth"] : undefined,
    cornerRadius: number(style["borderRadius"], 0),
    cornerCurve: style["borderCurve"] === "continuous" ? "continuous" : "circular",
    opacity: number(style["opacity"], 1),
    translate,
    scale,
    rotation,
    clips: scroll || style["overflow"] === "hidden" || style["overflow"] === "scroll",
    shadows: shadowsOf(style),
    interactive: style["pointerEvents"] !== "none" && style["pointerEvents"] !== "box-none",
  }
}

export type FontWeight = "regular" | "medium" | "semibold" | "bold"

export interface Typography {
  readonly color: number
  readonly fontSize: number
  readonly fontWeight: FontWeight
  readonly lineHeight: number | undefined
  readonly textAlign: "start" | "center" | "end" | "justify" | undefined
  readonly numberOfLines: number
}

// React Native's weights, 100 to 900 and their names, in the four NitroUI's labels draw.
function weight(value: unknown): FontWeight {
  const numeric =
    value === "bold" ? 700 : value === "normal" ? 400 : Number.parseInt(String(value ?? 400), 10)
  if (!Number.isFinite(numeric) || numeric < 500) {
    return "regular"
  }
  if (numeric < 600) {
    return "medium"
  }
  if (numeric < 700) {
    return "semibold"
  }
  return "bold"
}

function align(value: unknown): Typography["textAlign"] {
  if (value === "center" || value === "justify") {
    return value
  }
  if (value === "right") {
    return "end"
  }
  if (value === "left") {
    return "start"
  }
  return undefined
}

/** How a text with `style` and `numberOfLines` reads. */
export function typographyOf(style: Style, numberOfLines: unknown): Typography {
  const lineHeight = style["lineHeight"]
  return {
    color: nativeColor(style["color"]) ?? 0x000000ff,
    fontSize: number(style["fontSize"], 14),
    fontWeight: weight(style["fontWeight"]),
    lineHeight: typeof lineHeight === "number" && lineHeight > 0 ? lineHeight : undefined,
    textAlign: align(style["textAlign"]),
    numberOfLines: number(numberOfLines, 0),
  }
}
