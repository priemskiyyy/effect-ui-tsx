// NitroUI's natives as the host uses them, from its MIT packages' public API: the views of
// nitro-ui-renderer/hybrids, its gesture recognizers by their registered names, and the layout
// engine NitroUI installs as the global `nitroLayout`: Yoga, as app.json picks, the one Fabric uses.
import { NitroModules } from "nitro-core"
import type { API, NLNodeRef } from "nitro-ui-layout"
import { Application, ScrollView, ScrollViewContent } from "nitro-ui-renderer/hybrids"
import { HostKit, RichText } from "../../Modules/HostKit/src/index.ts"

export { Application, RichText, ScrollView, ScrollViewContent }
export type { API, NLNodeRef }
export type { View, TextInput, ViewController } from "nitro-ui-renderer/hybrids"

import type { View } from "nitro-ui-renderer/hybrids"

/** A UIKit animator NitroUI made, which runs a view's changes and can stop where it is. */
export type Animator = ReturnType<View["animate"]>

let kit: HostKit | undefined

/** The app's own UIKit helpers (see Modules/HostKit), made once. */
export const hostKit = (): HostKit => (kit ??= new HostKit())

/** The layout engine NitroUI installs before the app's code runs. */
export const layoutApi = (): API => nitroLayout

/** A view's node in the layout engine. */
export const layoutNode = (view: View): NLNodeRef =>
  nitroLayout.NLNodeFromHandle(view.layoutNodePtr)

/** A gesture's state, as UIKit reports it. */
export const GestureState = {
  Possible: 0,
  Began: 1,
  Changed: 2,
  Ended: 3,
  Cancelled: 4,
  Failed: 5,
} as const

interface Gesture {
  isEnabled: boolean
  readonly state: number
  readonly numberOfTouches: number
}

export interface Tap extends Gesture {
  numberOfTapsRequired: number
  numberOfTouchesRequired: number
  onTap?: ((recognizer: Tap, view: View) => void) | undefined
}

export interface LongPress extends Gesture {
  minimumPressDuration: number
  allowableMovement: number
  numberOfTapsRequired: number
  numberOfTouchesRequired: number
  onLongPress?: ((recognizer: LongPress, view: View) => void) | undefined
}

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Pan extends Gesture {
  maximumNumberOfTouches: number
  minimumNumberOfTouches: number
  translation(inParent: View): Point
  velocity(inParent: View): Point
  onPan?: ((recognizer: Pan, view: View) => void) | undefined
}

export type AnyGesture = Tap | LongPress | Pan

// NitroUI registers its recognizers by name, as its own generated bindings look them up.
const hybrid = <A>(name: string): new () => A =>
  NitroModules.getHybridClass(`renderer.${name}`) as unknown as new () => A

export const makeTap = (): Tap => new (hybrid<Tap>("TapGestureRecognizer"))()
export const makeLongPress = (): LongPress =>
  new (hybrid<LongPress>("LongPressGestureRecognizer"))()
export const makePan = (): Pan => new (hybrid<Pan>("PanGestureRecognizer"))()

/** A container view: a view that also draws gradients and shadows. */
export interface ContainerView extends View {
  setBackgroundGradient(gradient: {
    colors: Array<number>
    locations?: Array<number>
    start?: Point
    end?: Point
  }): void
  setBoxShadows(
    shadows: Array<{
      offsetX: number
      offsetY: number
      blurRadius: number
      spreadDistance: number
      color: number
      inset: boolean
    }>,
  ): void
}

/** The app's light or dark appearance, which UIKit's own views and the status bar follow. */
export interface Appearance {
  getColorScheme(): "light" | "dark"
  setColorScheme(scheme: "light" | "dark" | "auto"): void
}

export const makeAppearance = (): Appearance => new (hybrid<Appearance>("Appearance"))()

/** Hides the keyboard, whichever input it serves. */
export const dismissKeyboard = (): void => {
  const Keyboard = NitroModules.getHybridClass("renderer.Keyboard") as unknown as {
    dismiss(options?: { animated?: boolean }): Promise<void>
  }
  // The keyboard slides away on its own; nothing waits for it.
  Keyboard.dismiss({ animated: true }).catch(() => undefined)
}

/** UIKit's animation curves, as NitroUI's `animate` takes them. */
export const Curve = { Linear: 0, EaseIn: 1, EaseOut: 2, EaseInOut: 3 } as const
