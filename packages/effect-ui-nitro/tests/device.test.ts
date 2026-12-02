import assert from "node:assert/strict"
import { test } from "node:test"
import { callsOf, clear, kit, lastArgs, ViewController } from "./fake/nitro.ts"
import "./fake/install.ts"

// The kit's device on a fake NitroUI (see fake/nitro.ts): what the kit's device APIs hear and get
// back, as React Native's iOS modules would give it.

const { device } = await import("../src/device/device.ts")

function deviceOf(scale = 3) {
  const controller = new ViewController() as unknown as {
    view: { safeAreaInsets: { top: number; right: number; bottom: number; left: number } }
  }
  const eased: Array<number> = []
  const made = device(controller as never, scale, (seconds) => eased.push(seconds))
  const heard: Array<readonly [string, unknown]> = []
  const hear = (event: string) => made.on(event, (payload) => heard.push([event, payload]))
  return { controller, made, eased, heard, hear }
}

// First, as each window's device shares HostKit's one app state listener.
test("every window's device hears the app's state and accessibility settings", () => {
  const first = deviceOf()
  const second = deviceOf()
  first.hear("appStateDidChange")
  second.hear("appStateDidChange")
  second.hear("reduceMotionChanged")
  assert.equal(callsOf("setAppStateListener").length, 1)
  assert.equal(callsOf("setAccessibilityListener").length, 1)
  const [changed] = lastArgs("setAppStateListener") as [(state: string) => void]
  const [setting] = lastArgs("setAccessibilityListener") as [(name: string, on: boolean) => void]
  changed("background")
  setting("reduceMotion", true)
  assert.deepEqual(first.heard, [["appStateDidChange", { app_state: "background" }]])
  assert.deepEqual(second.heard, [
    ["appStateDidChange", { app_state: "background" }],
    ["reduceMotionChanged", true],
  ])
})

test("the keyboard is measured from the screen's bottom, and eases the layouts it moves", () => {
  clear()
  const { controller, eased, heard, hear } = deviceOf()
  controller.view.safeAreaInsets = { top: 59, right: 0, bottom: 34, left: 0 }
  hear("keyboardWillChangeFrame")
  hear("keyboardWillHide")
  const [inset] = lastArgs("addOnKeyboardInsetChangedListener") as [(inset: number) => void]
  inset(302)
  inset(0)
  const coordinates = heard.map(([event, payload]) => [
    event,
    (payload as { endCoordinates: object }).endCoordinates,
  ])
  assert.deepEqual(coordinates, [
    ["keyboardWillChangeFrame", { screenX: 0, screenY: 844 - 336, width: 390, height: 336 }],
    ["keyboardWillHide", { screenX: 0, screenY: 844, width: 390, height: 0 }],
  ])
  assert.deepEqual(eased, [0.25, 0.25])
})

test("dimensions are the window's, at the screen's scale, and follow its size", () => {
  clear()
  const { made, heard, hear } = deviceOf(2)
  const size = { width: 390, height: 844, scale: 2, fontScale: 1 }
  const info = made.module("DeviceInfo") as { getConstants(): object }
  assert.deepEqual(info.getConstants(), { Dimensions: { window: size, screen: size } })
  hear("didUpdateDimensions")
  const [resized] = lastArgs("addOnSizeChangedListener") as [() => void]
  resized()
  assert.deepEqual(heard, [["didUpdateDimensions", { window: size, screen: size }]])
  // A listener the kit lets go of hears no more.
  const stop = made.on("didUpdateDimensions", () => assert.fail("stopped"))
  stop()
  resized()
})

test("Linking opens what HostKit opens, and fails for what it can't", async () => {
  const linking = deviceOf().made.module("LinkingManager") as Record<
    string,
    (url?: string) => Promise<unknown>
  >
  const opened = linking["openURL"]!("https://effect.website")
  const [url, answer] = lastArgs("openURL", kit) as [string, (opened: boolean) => void]
  assert.equal(url, "https://effect.website")
  answer(true)
  await opened
  const refused = linking["openURL"]!("nowhere:")
  ;(lastArgs("openURL", kit)[1] as (opened: boolean) => void)(false)
  await assert.rejects(refused, /Nothing opened nowhere:/)
  const settings = linking["openSettings"]!()
  ;(lastArgs("openSettings", kit)[0] as (opened: boolean) => void)(true)
  await settings
  assert.equal(await linking["canOpenURL"]!("https://effect.website"), false)
  assert.equal(await linking["getInitialURL"]!(), null)
})

test("an alert answers with the button's index and its fields' values", () => {
  const alerts = deviceOf().made.module("AlertManager") as {
    alertWithArgs(args: object, answer: (index: string, value: unknown) => void): void
  }
  const answers: Array<readonly [string, unknown]> = []
  alerts.alertWithArgs(
    { title: "Sign in", buttons: [{ 0: "OK" }], type: "login-password" },
    (i, v) => answers.push([i, v]),
  )
  const [request, answer] = lastArgs("showAlert") as [
    { title: string; input: string },
    (index: number, values: Array<string>) => void,
  ]
  assert.deepEqual([request.title, request.input], ["Sign in", "login"])
  answer(0, ["me", "secret"])
  // With nothing to show it over, the alert answers no button.
  answer(-1, [])
  assert.deepEqual(answers, [
    ["0", { login: "me", password: "secret" }],
    ["-1", { login: "", password: "" }],
  ])
})

test("a share answers with the activity that shared it, or none", () => {
  const sheet = deviceOf().made.module("ActionSheetManager") as {
    showShareActionSheetWithOptions(
      options: object,
      failed: (error: Error) => void,
      shared: (completed: boolean, activity: string | null) => void,
    ): void
  }
  const answers: Array<readonly [boolean, string | null]> = []
  sheet.showShareActionSheetWithOptions(
    { message: "Native apps, written as plain TSX" },
    () => assert.fail("failed"),
    (completed, activity) => answers.push([completed, activity]),
  )
  const [request, shared] = lastArgs("share") as [
    { message: string },
    (completed: boolean, activity: string) => void,
  ]
  assert.equal(request.message, "Native apps, written as plain TSX")
  shared(true, "com.apple.UIKit.activity.CopyToPasteboard")
  shared(false, "")
  assert.deepEqual(answers, [
    [true, "com.apple.UIKit.activity.CopyToPasteboard"],
    [false, null],
  ])
})

test("app state, appearance, vibration and accessibility answer as React Native's modules do", () => {
  const { made } = deviceOf()
  const appState = made.module("AppState") as {
    getConstants(): object
    getCurrentAppState(answer: (state: object) => void): void
  }
  assert.deepEqual(appState.getConstants(), { initialAppState: "active" })
  appState.getCurrentAppState((state) => assert.deepEqual(state, { app_state: "active" }))
  const appearance = made.module("Appearance") as {
    setColorScheme(scheme: unknown): void
    getColorScheme(): unknown
  }
  appearance.setColorScheme(null)
  appearance.setColorScheme("dark")
  assert.deepEqual(
    callsOf("setColorScheme").map((call) => call.args[0]),
    ["auto", "dark"],
  )
  appearance.getColorScheme()
  const vibration = made.module("Vibration") as { vibrate(): void; cancel(): void }
  vibration.vibrate()
  vibration.cancel()
  assert.equal(callsOf("vibrate", kit).length, 1)
  const accessibility = made.module("AccessibilityManager") as Record<
    string,
    (answer: unknown) => void
  >
  accessibility["getCurrentReduceMotionState"]!((on: boolean) => assert.equal(on, false))
  assert.deepEqual(lastArgs("getAccessibilitySetting"), ["reduceMotion"])
  accessibility["announceForAccessibility"]!("Synced")
  assert.deepEqual(lastArgs("announce"), ["Synced"])
  // React Native's modules count their listeners; the device reports to its own.
  const linking = made.module("LinkingManager") as { addListener(): void; removeListeners(): void }
  linking.addListener()
  linking.removeListeners()
  assert.equal(made.module("Nothing"), undefined)
  assert.equal(made.os, "ios")
  assert.equal(made.color("red"), "red")
  made.blur()
})
