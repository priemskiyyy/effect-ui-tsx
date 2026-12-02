import type { Device } from "@effect/ui-native/Native"
import { dismissKeyboard, makeAppearance, nitro, type ViewController } from "../nitro.ts"
import { makeModules } from "./modules.ts"

// The device the app runs on, as the kit's device APIs read it: its keyboard events, from
// NitroUI's keyboard inset, its dimensions, from the root view and the screen, and React Native's
// iOS modules, on HostKit (see modules.ts). With these the kit's `Keyboard`, `Dimensions`,
// `KeyboardAvoidingView`, `Linking`, `Alert`, `Share`, `Vibration`, `AppState`, `Appearance` and
// `AccessibilityInfo` work on NitroUI unchanged.

// How long UIKit's keyboard takes to slide, in milliseconds.
const keyboardDuration = 250

export function device(
  controller: ViewController,
  /** The screen's points to pixels. */
  scale: number,
  /** Asks the host to animate its next layouts over `seconds`, as the keyboard moves. */
  easeLayouts: (seconds: number) => void,
): Device {
  const listeners = new Map<string, Set<Parameters<Device["on"]>[1]>>()
  const emit = (event: string, payload: unknown) => {
    for (const listener of listeners.get(event) ?? []) {
      listener(payload)
    }
  }
  const dimensions = () => {
    const { width, height } = controller.view.getFrame()
    const size = { width, height, scale, fontScale: 1 }
    return { window: size, screen: size }
  }
  controller.addOnSizeChangedListener(() => emit("didUpdateDimensions", dimensions()))
  controller.addOnKeyboardInsetChangedListener((inset) => {
    const { width, height } = controller.view.getFrame()
    // NitroUI measures the keyboard from the safe area's bottom; React Native, from the screen's.
    const keyboard = inset > 0 ? inset + controller.view.safeAreaInsets.bottom : 0
    easeLayouts(keyboardDuration / 1000)
    emit(keyboard > 0 ? "keyboardWillChangeFrame" : "keyboardWillHide", {
      endCoordinates: { screenX: 0, screenY: height - keyboard, width, height: keyboard },
      duration: keyboardDuration,
      easing: "keyboard",
    })
  })
  const modules: Readonly<Record<string, object>> = {
    ...makeModules(nitro().kit, makeAppearance(), emit),
    DeviceInfo: { getConstants: () => ({ Dimensions: dimensions() }) },
  }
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
    module: (name) => modules[name],
    blur: dismissKeyboard,
    color: (color) => color,
  }
}
