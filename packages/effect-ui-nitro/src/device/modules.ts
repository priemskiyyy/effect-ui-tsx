import type { AccessibilitySetting, Appearance, HostKit } from "../nitro.ts"
import {
  accessibilityNames,
  alertRequestOf,
  alertValueOf,
  schemeOf,
  shareRequestOf,
} from "./requests.ts"

// React Native's iOS modules that the kit's device APIs call, as HostKit and NitroUI's appearance
// do them: `Linking`, `Alert`, `Share`, `Vibration`, `AppState`, `Appearance` and
// `AccessibilityInfo`. The events React Native's modules send go to the device's listeners.

type Answer<A> = (value: A) => void

// React Native's modules count their listeners; these report to the device's listeners anyway.
const emitter = { addListener: () => {}, removeListeners: () => {} }

// HostKit has one app state listener and one accessibility listener for the app, so they are set
// once and tell every window's device.
const devices = new Set<(event: string, payload: unknown) => void>()
const tell = (event: string, payload: unknown) => {
  for (const emit of devices) {
    emit(event, payload)
  }
}

function listen(kit: HostKit, emit: (event: string, payload: unknown) => void): void {
  if (devices.size === 0) {
    kit.setAppStateListener((state) => tell("appStateDidChange", { app_state: state }))
    kit.setAccessibilityListener((setting, enabled) =>
      tell(accessibilityNames[setting][1], enabled),
    )
  }
  devices.add(emit)
}

export function makeModules(
  kit: HostKit,
  appearance: Appearance,
  emit: (event: string, payload: unknown) => void,
): Readonly<Record<string, object>> {
  listen(kit, emit)
  appearance.addOnColorSchemeChangedListener((colorScheme) =>
    emit("appearanceChanged", { colorScheme }),
  )

  const open = (url: string, ask: (url: string, answer: Answer<boolean>) => void) =>
    new Promise<void>((resolve, reject) =>
      ask(url, (opened) => (opened ? resolve() : reject(new Error(`Nothing opened ${url}`)))),
    )

  // `getCurrentReduceMotionState(answer)` and the rest, by React Native's names.
  const settings = Object.fromEntries(
    Object.entries(accessibilityNames).map(([setting, [getter]]) => [
      getter,
      (answer: Answer<boolean>) =>
        answer(kit.getAccessibilitySetting(setting as AccessibilitySetting)),
    ]),
  )

  return {
    LinkingManager: {
      ...emitter,
      openURL: (url: string) => open(url, (url, answer) => kit.openURL(url, answer)),
      canOpenURL: (url: string) => Promise.resolve(kit.canOpenURL(url)),
      getInitialURL: () => Promise.resolve(null),
      openSettings: () => open("app-settings:", (_, answer) => kit.openSettings(answer)),
    },
    AlertManager: {
      alertWithArgs(
        args: Readonly<Record<string, unknown>>,
        answer: (index: string, value: unknown) => void,
      ) {
        const request = alertRequestOf(args)
        kit.showAlert(request, (index, values) =>
          answer(String(index), alertValueOf(request.input, values)),
        )
      },
    },
    ActionSheetManager: {
      showShareActionSheetWithOptions(
        options: Readonly<Record<string, unknown>>,
        _failed: Answer<Error>,
        shared: (completed: boolean, activityType: string | null) => void,
      ) {
        kit.share(shareRequestOf(options), (completed, activity) =>
          shared(completed, activity === "" ? null : activity),
        )
      },
    },
    // iOS vibrates for as long as it does, so a pattern is the kit's to time.
    Vibration: { vibrate: () => kit.vibrate(), cancel: () => {} },
    AppState: {
      ...emitter,
      getConstants: () => ({ initialAppState: kit.getAppState() }),
      getCurrentAppState: (answer: Answer<{ readonly app_state: string }>) =>
        answer({ app_state: kit.getAppState() }),
    },
    Appearance: {
      ...emitter,
      getColorScheme: () => appearance.getColorScheme(),
      setColorScheme: (scheme: unknown) => appearance.setColorScheme(schemeOf(scheme)),
    },
    AccessibilityManager: {
      ...emitter,
      ...settings,
      announceForAccessibility: (text: string) => kit.announce(text),
    },
  }
}
