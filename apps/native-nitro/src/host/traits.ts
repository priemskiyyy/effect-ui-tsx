import type {
  AccessibilityInfo,
  Capitalize,
  InputLook,
  KeyboardKind,
  KeyboardTaps,
  PanAxis,
  ReturnKey,
} from "../../Modules/HostKit/src/index.ts"
import { nativeColor } from "./color.ts"
import { weightOf } from "./text.ts"

// React Native's props for what a view is to assistive technology and UI tests, for an input's
// look and keyboard, and for a scroll's keyboard, as HostKit takes them.

type Props = Readonly<Record<string, unknown>>

const string = (value: unknown): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined

// Roles UIKit reads as one control, so their texts are its label.
const controls = new Set(["button", "checkbox", "switch", "radio", "link", "tab", "menuitem"])

/**
 * What `props` make a view to VoiceOver and UI tests: `testID` as its identifier, and one element
 * when it is `accessible`, has a control's role, or is pressable, with its own label or else
 * `text`, what its texts say.
 */
export function accessibilityOf(
  props: Props,
  pressable: boolean,
  text: () => string | undefined,
): AccessibilityInfo {
  const role = string(props["role"]) ?? string(props["accessibilityRole"])
  const accessible = props["accessible"]
  const element =
    accessible === true || (accessible !== false && (pressable || controls.has(role ?? "")))
  const state = (props["accessibilityState"] ?? {}) as Readonly<Record<string, unknown>>
  const checked = state["checked"]
  const label = string(props["accessibilityLabel"]) ?? string(props["aria-label"])
  const info: AccessibilityInfo = {
    kind: element ? "element" : accessible === false ? "container" : "inherit",
    disabled: state["disabled"] === true,
    selected: state["selected"] === true,
    checked:
      checked === true
        ? "checked"
        : checked === false
          ? "unchecked"
          : checked === "mixed"
            ? "mixed"
            : "none",
  }
  const identifier = string(props["testID"])
  const named = label ?? (element ? text() : undefined)
  const hint = string(props["accessibilityHint"])
  return {
    ...info,
    ...(identifier === undefined ? {} : { identifier }),
    ...(named === undefined ? {} : { label: named }),
    ...(hint === undefined ? {} : { hint }),
    ...(role === undefined ? {} : { role }),
  }
}

const returnKeys: Readonly<Record<string, ReturnKey>> = {
  done: "done",
  go: "go",
  next: "next",
  search: "search",
  send: "send",
}

const keyboards: Readonly<Record<string, KeyboardKind>> = {
  "email-address": "email",
  numeric: "number",
  "number-pad": "number",
  "decimal-pad": "decimal",
  "phone-pad": "phone",
  url: "url",
}

const capitals: Readonly<Record<string, Capitalize>> = {
  none: "none",
  sentences: "sentences",
  words: "words",
  characters: "characters",
}

/** An input's text and keyboard, from its style and props, with React Native's defaults. */
export function inputLookOf(style: Props, props: Props): InputLook {
  const family = string(style["fontFamily"])
  const placeholder = nativeColor(props["placeholderTextColor"])
  const cursor = nativeColor(props["cursorColor"] ?? props["selectionColor"])
  const align = style["textAlign"]
  const look: InputLook = {
    fontSize: typeof style["fontSize"] === "number" ? style["fontSize"] : 14,
    fontWeight: weightOf(style["fontWeight"]),
    color: nativeColor(style["color"]) ?? 0x000000ff,
    align: align === "center" || align === "right" || align === "left" ? align : "auto",
    returnKey: returnKeys[String(props["returnKeyType"])] ?? "standard",
    keyboard: keyboards[String(props["keyboardType"])] ?? "standard",
    secure: props["secureTextEntry"] === true,
    autoCorrect: props["autoCorrect"] !== false,
    autoCapitalize: capitals[String(props["autoCapitalize"])] ?? "sentences",
  }
  return {
    ...look,
    ...(family === undefined ? {} : { fontFamily: family }),
    ...(placeholder === undefined ? {} : { placeholderColor: placeholder }),
    ...(cursor === undefined ? {} : { cursorColor: cursor }),
  }
}

/** React Native's `keyboardShouldPersistTaps`, whose booleans are its old spelling. */
export function keyboardTapsOf(value: unknown): KeyboardTaps {
  if (value === "always" || value === true) {
    return "always"
  }
  return value === "handled" ? "handled" : "never"
}

/** The axis the kit's `Pan` asks to move along before it takes the touch. */
export const panAxisOf = (value: unknown): PanAxis =>
  value === "x" || value === "y" ? value : "free"
