import type {
  AccessibilityInfo,
  Capitalize,
  CheckedState,
  InputLook,
  KeyboardKind,
  KeyboardTaps,
  PanAxis,
  ReturnKey,
} from "../nitro.ts"
import { nativeColor } from "./color.ts"
import { weightOf } from "./text.ts"
import { entryOf, optional, stringOf, type Style } from "./values.ts"

// React Native's props for what a view is to assistive technology and UI tests, for an input's
// look and keyboard, and for a scroll's keyboard, as HostKit takes them.

// Roles UIKit reads as one control, so their texts are its label.
const controls = new Set(["button", "checkbox", "switch", "radio", "link", "tab", "menuitem"])

const checks: Readonly<Record<string, CheckedState>> = {
  true: "checked",
  false: "unchecked",
  mixed: "mixed",
}

/** What a view is to VoiceOver before the host says anything: as UIKit makes it. */
export const plainAccessibility: AccessibilityInfo = {
  kind: "inherit",
  disabled: false,
  selected: false,
  checked: "none",
}

/**
 * What `props` make a view to VoiceOver and UI tests: `testID` as its identifier, and one element
 * when it is `accessible`, has a control's role, or is pressable, with its own label or else
 * `text`, what its texts say.
 */
export function accessibilityOf(
  props: Style,
  pressable: boolean,
  text: () => string | undefined,
): AccessibilityInfo {
  const role = stringOf(props["role"]) ?? stringOf(props["accessibilityRole"])
  const accessible = props["accessible"]
  const element =
    accessible === true || (accessible !== false && (pressable || controls.has(role ?? "")))
  const state = (props["accessibilityState"] ?? {}) as Readonly<Record<string, unknown>>
  const label = stringOf(props["accessibilityLabel"]) ?? stringOf(props["aria-label"])
  return {
    kind: element ? "element" : accessible === false ? "container" : "inherit",
    disabled: state["disabled"] === true,
    selected: state["selected"] === true,
    checked: entryOf(checks, state["checked"]) ?? "none",
    ...optional("identifier", stringOf(props["testID"])),
    ...optional("label", label ?? (element ? text() : undefined)),
    ...optional("hint", stringOf(props["accessibilityHint"])),
    ...optional("role", role),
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

/** React Native's `keyboardType`, as the keyboard UIKit shows. */
export const keyboardOf = (value: unknown): KeyboardKind => entryOf(keyboards, value) ?? "standard"

const capitals: Readonly<Record<string, Capitalize>> = {
  none: "none",
  sentences: "sentences",
  words: "words",
  characters: "characters",
}

/** An input's text and keyboard, from its style and props, with React Native's defaults. */
export function inputLookOf(style: Style, props: Style): InputLook {
  const family = stringOf(style["fontFamily"])
  const placeholder = nativeColor(props["placeholderTextColor"])
  const cursor = nativeColor(props["cursorColor"] ?? props["selectionColor"])
  const align = style["textAlign"]
  const look: InputLook = {
    fontSize: typeof style["fontSize"] === "number" ? style["fontSize"] : 14,
    fontWeight: weightOf(style["fontWeight"]),
    color: nativeColor(style["color"]) ?? 0x000000ff,
    align: align === "center" || align === "right" || align === "left" ? align : "auto",
    returnKey: entryOf(returnKeys, props["returnKeyType"]) ?? "standard",
    keyboard: keyboardOf(props["keyboardType"]),
    secure: props["secureTextEntry"] === true,
    autoCorrect: props["autoCorrect"] !== false,
    autoCapitalize: entryOf(capitals, props["autoCapitalize"]) ?? "sentences",
  }
  return {
    ...look,
    ...optional("fontFamily", family),
    ...optional("placeholderColor", placeholder),
    ...optional("cursorColor", cursor),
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
