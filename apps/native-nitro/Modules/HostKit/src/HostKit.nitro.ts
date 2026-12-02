import { iOS, type HybridObject } from "nitro-core"
import type { ScrollView, TextInput, View } from "nitro-ui-renderer/hybrids"
import type { RichTextAlign } from "./RichText.nitro"

export * from "#nitro/HostKit"

/**
 * Whether a view is one accessibility element, such as a button whose texts read as its label,
 * a container of elements, or left as UIKit has it.
 */
export type AccessibilityKind = "inherit" | "element" | "container"

/** A checkbox's state, read out as its value. */
export type CheckedState = "none" | "checked" | "unchecked" | "mixed"

/** What a view is to assistive technology and to UI tests. */
export interface AccessibilityInfo {
  /** The `testID`: UI tests find the view by it. */
  identifier?: string
  label?: string
  hint?: string
  kind: AccessibilityKind
  /** React Native's `role`, such as `button`, `checkbox`, `header` or `link`. */
  role?: string
  disabled: boolean
  selected: boolean
  checked: CheckedState
}

export type ReturnKey = "standard" | "done" | "go" | "next" | "search" | "send"
export type KeyboardKind = "standard" | "email" | "number" | "decimal" | "phone" | "url"
export type Capitalize = "none" | "sentences" | "words" | "characters"

/** An input's text, placeholder and keyboard. */
export interface InputLook {
  fontSize: number
  fontWeight: number
  fontFamily?: string
  /** 0xRRGGBBAA. */
  color: number
  placeholderColor?: number
  /** The caret's and the selection's color. */
  cursorColor?: number
  align: RichTextAlign
  returnKey: ReturnKey
  keyboard: KeyboardKind
  secure: boolean
  autoCorrect: boolean
  autoCapitalize: Capitalize
}

/** What happened to an input: it took focus, lost it, or its return key was pressed. */
export type InputEvent = "focus" | "blur" | "submit"

/** The direction a pan must move in before it takes the touch from a scroll view. */
export type PanAxis = "free" | "x" | "y"

/** When a tap on a scroll view closes the keyboard, as React Native's `keyboardShouldPersistTaps`. */
export type KeyboardTaps = "never" | "always" | "handled"

/** UIKit behavior that NitroUI's views don't expose, for the Effect UI host. */
@iOS({ language: "swift", implementation: { className: "HybridHostKit" } })
export declare class HostKit extends HybridObject {
  public constructor()
  setAccessibility(view: View, info: AccessibilityInfo): void
  setInputLook(input: TextInput, look: InputLook): void
  /** Calls `listener` as the input gains and loses focus, and on its return key; undefined stops. */
  setInputListener(input: TextInput, listener: ((event: InputEvent) => void) | undefined): void
  /**
   * Lets the view's pans begin only when their movement runs along `axis`, so a scroll view can
   * take the rest. Set it again after changing the view's gesture recognizers.
   */
  setPanAxis(view: View, axis: PanAxis): void
  /**
   * Tiles the view's background with a radial gradient centered in each `tileWidth` by
   * `tileHeight` tile: `colors` at `radii` points from the center, and clear beyond the last.
   * An empty `colors` removes the pattern.
   */
  setRadialPattern(
    view: View,
    tileWidth: number,
    tileHeight: number,
    colors: number[],
    radii: number[],
  ): void
  /**
   * Closes the keyboard on taps as `taps` says, and keeps a focused input above the keyboard by
   * insetting and scrolling the scroll view.
   */
  setScrollKeyboard(scroll: ScrollView, taps: KeyboardTaps, avoid: boolean): void
}
