// Colors as NitroUI's natives take them: an unsigned 0xRRGGBBAA number. Effect UI's native styles
// write them as React Native does: a hex string, rgb() or rgba(), a name, or a number in React
// Native's processed form, 0xAARRGGBB.

import { entryOf } from "./values.ts"

const names: Readonly<Record<string, number>> = {
  transparent: 0x00000000,
  black: 0x000000ff,
  white: 0xffffffff,
  red: 0xff0000ff,
  green: 0x008000ff,
  blue: 0x0000ffff,
  gray: 0x808080ff,
  grey: 0x808080ff,
  orange: 0xffa500ff,
  yellow: 0xffff00ff,
  purple: 0x800080ff,
}

const byte = (value: number) => Math.max(0, Math.min(255, Math.round(value)))

const pack = (red: number, green: number, blue: number, alpha: number) =>
  ((byte(red) << 24) | (byte(green) << 16) | (byte(blue) << 8) | byte(alpha)) >>> 0

// #rgb, #rgba, #rrggbb or #rrggbbaa.
function hex(text: string): number | undefined {
  const digits = text.slice(1)
  if (!/^[0-9a-f]+$/i.test(digits)) {
    return undefined
  }
  if (digits.length === 3 || digits.length === 4) {
    const [r, g, b, a = "ff"] = digits.split("").map((digit) => digit + digit)
    return pack(parseInt(r!, 16), parseInt(g!, 16), parseInt(b!, 16), parseInt(a, 16))
  }
  if (digits.length === 6 || digits.length === 8) {
    const alpha = digits.length === 8 ? parseInt(digits.slice(6, 8), 16) : 255
    return pack(
      parseInt(digits.slice(0, 2), 16),
      parseInt(digits.slice(2, 4), 16),
      parseInt(digits.slice(4, 6), 16),
      alpha,
    )
  }
  return undefined
}

// rgb(r, g, b) or rgba(r, g, b, a), with a from 0 to 1.
function rgb(text: string): number | undefined {
  const match = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(
    text,
  )
  if (match === null) {
    return undefined
  }
  const [, r, g, b, a = "1"] = match
  return pack(Number(r), Number(g), Number(b), Number(a) * 255)
}

/** The color NitroUI draws for `value`, or `undefined` for none or one it can't read. */
export function nativeColor(value: unknown): number | undefined {
  if (typeof value === "number") {
    // React Native's processed form, 0xAARRGGBB.
    return (((value << 8) | ((value >>> 24) & 0xff)) >>> 0) as number
  }
  if (typeof value !== "string") {
    return undefined
  }
  const text = value.trim()
  if (text.startsWith("#")) {
    return hex(text)
  }
  if (text.startsWith("rgb")) {
    return rgb(text)
  }
  return entryOf(names, text.toLowerCase())
}
