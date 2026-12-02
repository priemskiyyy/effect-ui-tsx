// NitroUI's natives, in the one module that names them: its views, its layout engine, its gesture
// recognizers, its images, its appearance and keyboard, and HostKit, this package's own module for
// what NitroUI's views do not have yet. All of it is NitroUI's MIT packages' public API.
//
// nitro-ui-renderer exports its views from `nitro-ui-renderer/hybrids`. Everything else it exports
// from its root, alongside its React renderer, which this package neither bundles nor type-checks. So
// the types here are read off the views where they can be, the three recognizers, the image view
// and the appearance are declared with the members the host uses, the classes NitroUI registers by name
// are made by that name, as its own bindings make them, and its enums are plain numbers.
import { NitroModules } from "nitro-core"
import type { API, NLNodeRef } from "nitro-ui-layout"
import {
  Application,
  ImageFactory,
  ImageLoader,
  ScrollView,
  ScrollViewContent,
  ViewController,
  Window,
  type Image,
  type TextInput,
  type View,
} from "nitro-ui-renderer/hybrids"
import { HostKit, RichText } from "./native/index.ts"
export type { HostKit }

export {
  Application,
  ImageFactory,
  ImageLoader,
  RichText,
  ScrollView,
  ScrollViewContent,
  ViewController,
  Window,
}
export type {
  AccessibilityInfo,
  AccessibilitySetting,
  AlertInput,
  AlertRequest,
  AppStateName,
  Capitalize,
  CheckedState,
  ControlSize,
  IndicatorLook,
  InputEvent,
  InputLook,
  KeyboardKind,
  KeyboardTaps,
  ModalStyle,
  ModalTransition,
  PanAxis,
  RefreshLook,
  ReturnKey,
  RichTextAlign,
  ScrollEvent,
  ScrollPhase,
  ShareRequest,
  SwitchLook,
  TextRun,
} from "./native/index.ts"
export type { API, Image, NLNodeRef, TextInput, View }

/** A view that also draws a gradient and shadows, as `Application.createView` makes. */
export type ContainerView = ReturnType<typeof Application.createView>
/** A UIKit animator running a view's changes, which can stop where it is. */
export type Animator = ReturnType<View["animate"]>
/** The window's safe area, in points from each edge. */
export type EdgeInsets = View["safeAreaInsets"]
/** A gesture recognizer, as a view takes them. */
export type GestureRecognizer = NonNullable<Parameters<View["setGestureRecognizers"]>[0]>[number]
type GestureRecognizerState = GestureRecognizer["state"]
type AnimationCurve = Parameters<View["animate"]>[1]

export interface Point {
  readonly x: number
  readonly y: number
}

export interface TapGestureRecognizer extends GestureRecognizer {
  onTap?: ((recognizer: TapGestureRecognizer, view: View) => void) | undefined
}

export interface LongPressGestureRecognizer extends GestureRecognizer {
  minimumPressDuration: number
  allowableMovement: number
  onLongPress?: ((recognizer: LongPressGestureRecognizer, view: View) => void) | undefined
}

export interface PanGestureRecognizer extends GestureRecognizer {
  translation(inParent: View): Point
  velocity(inParent: View): Point
  onPan?: ((recognizer: PanGestureRecognizer, view: View) => void) | undefined
}

/** A view that draws an image, as NitroUI's `<Image>` does. */
export interface ImageView extends View {
  image?: Image | ImageLoader | undefined
  resizeMode?: "cover" | "contain" | "center" | "stretch" | undefined
  /** Paints the image's pixels in one color, keeping their alpha. Undefined takes it away. */
  setTintColor(color?: number): void
}

/** NitroUI's `GestureRecognizerState`. */
export const GestureState = {
  Possible: 0,
  Began: 1,
  Changed: 2,
  Ended: 3,
  Cancelled: 4,
  Failed: 5,
} as const satisfies Readonly<Record<string, GestureRecognizerState>>

/** NitroUI's `AnimationCurve`, as a view's `animate` takes it. */
export const Curve = {
  Linear: 0,
  EaseIn: 1,
  EaseOut: 2,
  EaseInOut: 3,
} as const satisfies Readonly<Record<string, AnimationCurve>>

// A class NitroUI registers under `renderer.<name>`.
const registered = <A>(name: string): A => NitroModules.getHybridClass(`renderer.${name}`) as A

export const makeTap = (): TapGestureRecognizer =>
  new (registered<new () => TapGestureRecognizer>("TapGestureRecognizer"))()

export const makeLongPress = (): LongPressGestureRecognizer =>
  new (registered<new () => LongPressGestureRecognizer>("LongPressGestureRecognizer"))()

export const makePan = (): PanGestureRecognizer =>
  new (registered<new () => PanGestureRecognizer>("PanGestureRecognizer"))()

export const makeImageView = (): ImageView => new (registered<new () => ImageView>("ImageView"))()

/** The app's light or dark appearance, which UIKit's own views and the status bar follow. */
export interface Appearance {
  getColorScheme(): "light" | "dark"
  setColorScheme(scheme: "light" | "dark" | "auto"): void
  addOnColorSchemeChangedListener(listener: (scheme: "light" | "dark") => void): {
    remove(): void
  }
}

export const makeAppearance = (): Appearance =>
  new (registered<new () => Appearance>("Appearance"))()

/** Hides the keyboard, whichever input it serves. It slides away on its own; nothing waits. */
export const dismissKeyboard = (): void => {
  const keyboard = registered<{ dismiss(options?: { animated?: boolean }): Promise<void> }>(
    "Keyboard",
  )
  keyboard.dismiss({ animated: true }).catch(() => undefined)
}

/** What the host reaches through NitroUI: its layout engine, and HostKit. */
export interface Natives {
  readonly layout: API
  readonly kit: HostKit
}

let natives: Natives | undefined

/**
 * NitroUI's layout engine, which it installs as the global `nitroLayout` before the app runs, and
 * HostKit, made once.
 */
export function nitro(): Natives {
  if (natives === undefined) {
    natives = { layout: nitroLayout, kit: new HostKit() }
  }
  return natives
}

/** A view's node in the layout engine. */
export const layoutNode = (view: View): NLNodeRef =>
  nitro().layout.NLNodeFromHandle(view.layoutNodePtr)
