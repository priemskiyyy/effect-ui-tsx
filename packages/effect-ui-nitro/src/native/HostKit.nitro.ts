import { iOS, type HybridObject } from "nitro-core"
import type { ScrollView, TextInput, View, ViewController } from "nitro-ui-renderer/hybrids"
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

/** Where a scroll view's content is, and how big it and the scroll view are, in points. */
export interface ScrollEvent {
  phase: ScrollPhase
  x: number
  y: number
  contentWidth: number
  contentHeight: number
  width: number
  height: number
}

/**
 * What a scroll view just did: it moved, a finger began or stopped dragging it, or it began or
 * stopped gliding on after the finger left.
 */
export type ScrollPhase = "scroll" | "beginDrag" | "endDrag" | "momentumBegin" | "momentumEnd"

/** A pull-to-refresh control's look, and whether it shows that it's refreshing. */
export interface RefreshLook {
  refreshing: boolean
  /** 0xRRGGBBAA. */
  tintColor?: number
  /** The text under the spinner. */
  title?: string
  titleColor?: number
  /** How far down the spinner sits, in points. */
  offset: number
}

/** A switch's state and colors, each 0xRRGGBBAA. */
export interface SwitchLook {
  on: boolean
  disabled: boolean
  thumbColor?: number
  /** The track while off. */
  offColor?: number
  /** The track while on. */
  onColor?: number
}

/** A spinner's state, color and size. */
export interface IndicatorLook {
  animating: boolean
  color?: number
  large: boolean
  hidesWhenStopped: boolean
}

/** A control's own size, in points. */
export interface ControlSize {
  width: number
  height: number
}

/** The app's state, as React Native's `AppState` names it. */
export type AppStateName = "active" | "background" | "inactive"

/** The text fields an alert asks for: none, one, one that hides what is typed, or a login. */
export type AlertInput = "none" | "plain" | "secure" | "login"

/** An alert: its text, its buttons in order, and which of them cancels, destroys or leads. */
export interface AlertRequest {
  title?: string
  message?: string
  buttons: string[]
  cancelIndex?: number
  destructiveIndex?: number
  preferredIndex?: number
  input: AlertInput
  /** The first field's text. */
  defaultValue?: string
  keyboard: KeyboardKind
}

/** What to share, and the share sheet's activities to leave out. */
export interface ShareRequest {
  message?: string
  url?: string
  /** The subject, for an activity that takes one, such as mail. */
  subject?: string
  excluded: string[]
}

/** An accessibility setting the system reports, as React Native's `AccessibilityInfo` names it. */
export type AccessibilitySetting =
  | "screenReader"
  | "reduceMotion"
  | "invertColors"
  | "grayscale"
  | "boldText"
  | "reduceTransparency"
  | "darkerSystemColors"

/** How a modal covers the app, as React Native's `presentationStyle` names it. */
export type ModalStyle = "fullScreen" | "pageSheet" | "formSheet" | "overFullScreen"

/** How a modal comes in and goes: from the bottom, by fading, or at once. */
export type ModalTransition = "slide" | "fade" | "none"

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
  /**
   * Calls `listener` as the scroll view scrolls and as dragging and gliding begin and end, for the
   * phases in `phases` only; undefined, or no phases, stops.
   */
  setScrollListener(
    scroll: ScrollView,
    phases: ScrollPhase[],
    listener: ((event: ScrollEvent) => void) | undefined,
  ): void
  /** Scrolls the content to `x`, `y`, kept within what the scroll view can show. */
  scrollTo(scroll: ScrollView, x: number, y: number, animated: boolean): void
  /** Shows the scroll view's indicators for a moment, as UIKit does when a list first appears. */
  flashScrollIndicators(scroll: ScrollView): void
  /** Moves VoiceOver to the view. */
  focusAccessibility(view: View): void
  /** Gives the scroll view a pull-to-refresh control, or takes it away when `look` is undefined. */
  setRefresh(scroll: ScrollView, look: RefreshLook | undefined): void
  /** Calls `listener` when the user pulls the scroll view's refresh control; undefined stops. */
  setRefreshListener(scroll: ScrollView, listener: (() => void) | undefined): void
  /**
   * Draws a UIKit switch, centered in the view, showing `look.on` until the next call. Returns the
   * switch's own size.
   */
  setSwitch(view: View, look: SwitchLook): ControlSize
  /** Calls `listener` with the state the user toggles the view's switch to; undefined stops. */
  setSwitchListener(view: View, listener: ((on: boolean) => void) | undefined): void
  /** Draws a UIKit spinner, centered in the view. */
  setActivityIndicator(view: View, look: IndicatorLook): void

  /** Opens `url` in the app that takes it, and tells `listener` whether one did. */
  openURL(url: string, listener: (opened: boolean) => void): void
  /** Whether an app on the device takes `url`, as far as the app's queried schemes let it see. */
  canOpenURL(url: string): boolean
  /** Opens the app's page in Settings, and tells `listener` whether it did. */
  openSettings(listener: (opened: boolean) => void): void
  /** Vibrates the device, as long as iOS's own vibration lasts. */
  vibrate(): void
  getAppState(): AppStateName
  /** Calls `listener` as the app becomes active, inactive or goes to the background. */
  setAppStateListener(listener: ((state: AppStateName) => void) | undefined): void
  /**
   * Shows an alert over the app, and calls `listener` once with the index of the button pressed
   * and its fields' text, or with -1 if there was nothing to show it over.
   */
  showAlert(request: AlertRequest, listener: (index: number, values: string[]) => void): void
  /**
   * Shows the share sheet, and calls `listener` once it closes: whether something was shared, and
   * the activity that shared it, or an empty string. It calls it at once, not shared, if there was
   * nothing to show the sheet over.
   */
  share(request: ShareRequest, listener: (completed: boolean, activity: string) => void): void
  /**
   * Presents `controller` over what the app shows, calling `shown` once it is on screen. A sheet
   * the user may swipe away calls `closed` when they do, and so does a modal there was nothing to
   * present over.
   */
  presentModal(
    controller: ViewController,
    style: ModalStyle,
    transition: ModalTransition,
    transparent: boolean,
    swipeable: boolean,
    shown: () => void,
    closed: () => void,
  ): void
  /** Takes a modal `controller` away, if it is still there. */
  dismissModal(controller: ViewController, transition: ModalTransition): void
  /** Has VoiceOver read `text` out. */
  announce(text: string): void
  getAccessibilitySetting(setting: AccessibilitySetting): boolean
  /** Calls `listener` as an accessibility setting changes, with its new value. */
  setAccessibilityListener(
    listener: ((setting: AccessibilitySetting, enabled: boolean) => void) | undefined,
  ): void
}
