// The showcase on React Native's Fabric, in place of Expo's registerRootComponent. It mounts the
// showcase on each surface native starts, with the scheme the device is in, and shows a scheme
// through the system's appearance. There is no React in the bundle.
import { Appearance, StatusBar } from "@effect/ui-native/kit"
import * as Native from "@effect/ui-native/Native"
import * as NativeApp from "@effect/ui-native/NativeApp"
import * as DevToolsHeadless from "@effect/ui-devtools/DevToolsHeadless"
import { Effect, Layer } from "effect"
import { App } from "./App.tsx"
import { ApplyScheme } from "./scheme.ts"
import { monoFor } from "./ui/index.ts"

// iOS takes the scheme for the whole app, so the keyboard and the system's sheets follow it.
// Android would restart the activity to apply one, so there the app redraws itself in the scheme,
// and the status bar's icons turn to match.
const applyScheme = ApplyScheme.toLayer(({ scheme }) =>
  Effect.flatMap(Native.Device, (device) =>
    device.os === "android"
      ? StatusBar.setStyle(scheme === "dark" ? "light-content" : "dark-content")
      : Appearance.setColorScheme(scheme),
  ),
)

// In development, the message log goes to Effect UI's devtools: run `pnpm devtools` and open the
// page it prints to watch each message, Model and Command, or point an agent at its MCP server.
// The simulator reaches the Mac at 127.0.0.1.
const devtools =
  process.env.NODE_ENV === "production" ? Layer.empty : DevToolsHeadless.layer({ host: "native" })

// The scheme the device is in, and the platform's monospace.
const props = Effect.gen(function* () {
  const scheme = yield* Appearance.get
  const device = yield* Native.Device
  return { engine: "Fabric · no React", initialDark: scheme === "dark", mono: monoFor(device.os) }
})

NativeApp.register(
  NativeApp.mount(App, props).pipe(Layer.provide(applyScheme), Layer.provide(devtools)),
)
