import type { Device } from "@effect/ui-native/Native"
import { dismissKeyboard, type ViewController } from "./nitro.ts"

// The device the app runs on, as the kit's device APIs read it: its keyboard events, from
// NitroUI's keyboard inset, and its dimensions, from the root view. With these the kit's
// `Keyboard`, `Dimensions` and `KeyboardAvoidingView` work on NitroUI unchanged.

// How long UIKit's keyboard takes to slide, in milliseconds.
const keyboardDuration = 250

export function device(
  controller: ViewController,
  /** Asks the host to animate its next layout over `seconds`, as the keyboard moves. */
  animateLayout: (seconds: number) => void,
): Device {
  const listeners = new Map<string, Set<(payload: any) => void>>()
  const emit = (event: string, payload: unknown) => {
    for (const listener of listeners.get(event) ?? []) {
      listener(payload)
    }
  }
  const dimensions = () => {
    const { width, height } = controller.view.getFrame()
    const size = { width, height, scale: 3, fontScale: 1 }
    return { window: size, screen: size }
  }
  controller.addOnSizeChangedListener(() => emit("didUpdateDimensions", dimensions()))
  controller.addOnKeyboardInsetChangedListener((inset) => {
    const { width, height } = controller.view.getFrame()
    // NitroUI measures the keyboard from the safe area's bottom; React Native, from the screen's.
    const keyboard = inset > 0 ? inset + controller.view.safeAreaInsets.bottom : 0
    animateLayout(keyboardDuration / 1000)
    emit(keyboard > 0 ? "keyboardWillChangeFrame" : "keyboardWillHide", {
      endCoordinates: { screenX: 0, screenY: height - keyboard, width, height: keyboard },
      duration: keyboardDuration,
      easing: "keyboard",
    })
  })
  return {
    os: "ios",
    on(event, listener) {
      const set = listeners.get(event) ?? new Set()
      set.add(listener)
      listeners.set(event, set)
      return () => {
        set.delete(listener)
      }
    },
    module(name) {
      if (name === "DeviceInfo") {
        return { getConstants: () => ({ Dimensions: dimensions() }) }
      }
      return undefined
    },
    blur: dismissKeyboard,
    color: (color) => color,
  }
}
