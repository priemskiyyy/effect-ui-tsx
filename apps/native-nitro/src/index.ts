// The app's entry: NitroUI's runtime first, then the showcase's App, shared with the Fabric
// example, mounted on each window NitroUI opens and drawn by effect-ui-nitro, an Effect UI host for
// NitroUI. There is no React in the bundle.
import "nitro-ui-runtime"
import "nitro-networking/installNetworkingGlobals"
import { Effect, Layer } from "effect"
import { App, ApplyScheme, monoFor } from "native-example"
import * as NitroApp from "effect-ui-nitro"

// The showcase's light and dark switch, as NitroUI's appearance: UIKit's own colors follow it.
const applyScheme = ApplyScheme.toLayer(({ scheme }) =>
  Effect.sync(() => NitroApp.makeAppearance().setColorScheme(scheme)),
)

// Read once the window exists: NitroUI knows the system's appearance only then.
const props = Effect.sync(() => ({
  engine: "NitroUI · no React",
  initialDark: NitroApp.makeAppearance().getColorScheme() === "dark",
  mono: monoFor("ios"),
}))

NitroApp.register(NitroApp.mount(App, props).pipe(Layer.provide(applyScheme)))
