// The showcase on React Native's Fabric, in place of Expo's registerRootComponent. It mounts the
// showcase on each surface native starts, with the scheme the device is in, and shows a scheme
// through the system's appearance. There is no React in the bundle.
import { Appearance } from "@effect/ui-native/kit"
import * as NativeApp from "@effect/ui-native/NativeApp"
import { Effect, Layer } from "effect"
import { App, ApplyScheme } from "effect-ui-tsx-showcase"

const applyScheme = ApplyScheme.toLayer(({ scheme }) => Appearance.setColorScheme(scheme))

const props = Effect.map(Appearance.get, (scheme) => ({
  engine: "Fabric · no React",
  initialDark: scheme === "dark",
}))

NativeApp.register(NativeApp.mount(App, props).pipe(Layer.provide(applyScheme)))
