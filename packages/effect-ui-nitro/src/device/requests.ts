import type { AccessibilitySetting, AlertInput, AlertRequest, ShareRequest } from "../nitro.ts"
import { keyboardOf } from "../style/traits.ts"
import { entryOf, oneOf, optional, stringOf, type Style } from "../style/values.ts"

// What the kit asks React Native's modules for, read into HostKit's requests: an alert, a share,
// and the accessibility settings by their React Native names.

const indexOf = (key: unknown): number | undefined => {
  const index = typeof key === "string" ? Number.parseInt(key, 10) : Number.NaN
  return Number.isNaN(index) ? undefined : index
}

const inputs: Readonly<Record<string, AlertInput>> = {
  "plain-text": "plain",
  "secure-text": "secure",
  "login-password": "login",
}

/**
 * The alert for `AlertManager.alertWithArgs`: its buttons are `{ [index]: text }`, and the
 * buttons that cancel, destroy or lead are named by their index as a string.
 */
export function alertRequestOf(args: Style): AlertRequest {
  const buttons = Array.isArray(args["buttons"]) ? (args["buttons"] as ReadonlyArray<unknown>) : []
  return {
    buttons: buttons.map((button) => String(Object.values(button as object)[0] ?? "")),
    input: entryOf(inputs, args["type"]) ?? "none",
    keyboard: keyboardOf(args["keyboardType"]),
    ...optional("title", stringOf(args["title"])),
    ...optional("message", stringOf(args["message"])),
    ...optional("defaultValue", stringOf(args["defaultValue"])),
    ...optional("cancelIndex", indexOf(args["cancelButtonKey"])),
    ...optional("destructiveIndex", indexOf(args["destructiveButtonKey"])),
    ...optional("preferredIndex", indexOf(args["preferredButtonKey"])),
  }
}

/** What an alert's fields answer, as React Native's: a login's two, or the one field's text. */
export const alertValueOf = (input: AlertInput, values: ReadonlyArray<string>): unknown =>
  input === "login" ? { login: values[0] ?? "", password: values[1] ?? "" } : values[0]

/** The share for `ActionSheetManager.showShareActionSheetWithOptions`. */
export function shareRequestOf(options: Style): ShareRequest {
  const excluded = options["excludedActivityTypes"]
  return {
    excluded: Array.isArray(excluded) ? excluded.filter((each) => typeof each === "string") : [],
    ...optional("message", stringOf(options["message"])),
    ...optional("url", stringOf(options["url"])),
    ...optional("subject", stringOf(options["subject"])),
  }
}

/** React Native's iOS getter and event for each accessibility setting. */
export const accessibilityNames = {
  screenReader: ["getCurrentVoiceOverState", "screenReaderChanged"],
  reduceMotion: ["getCurrentReduceMotionState", "reduceMotionChanged"],
  invertColors: ["getCurrentInvertColorsState", "invertColorsChanged"],
  grayscale: ["getCurrentGrayscaleState", "grayscaleChanged"],
  boldText: ["getCurrentBoldTextState", "boldTextChanged"],
  reduceTransparency: ["getCurrentReduceTransparencyState", "reduceTransparencyChanged"],
  darkerSystemColors: ["getCurrentDarkerSystemColorsState", "darkerSystemColorsChanged"],
} as const satisfies Readonly<Record<AccessibilitySetting, readonly [string, string]>>

/** React Native's color scheme override: light, dark, or the system's. */
export const schemeOf = (value: unknown): "light" | "dark" | "auto" =>
  oneOf(value, ["light", "dark", "auto"], "auto")
