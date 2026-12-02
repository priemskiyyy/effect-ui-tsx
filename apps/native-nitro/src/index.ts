// The app's entry: NitroUI's runtime first, then the showcase's App, shared with the Fabric
// example, mounted on each window NitroUI opens and drawn by this app's Effect UI host. There is
// no React in the bundle.
import "nitro-ui-runtime"
import "nitro-networking/installNetworkingGlobals"
import { Effect, Layer } from "effect"
import { App, ApplyScheme, monoFor } from "native-example"
import * as NitroApp from "./host/app.ts"
import { makeAppearance } from "./host/nitro.ts"

// The showcase's light and dark switch, as NitroUI's appearance: UIKit's own colors follow it.
const applyScheme = ApplyScheme.toLayer(({ scheme }) =>
  Effect.sync(() => makeAppearance().setColorScheme(scheme)),
)

// Read once the window exists: NitroUI knows the system's appearance only then.
const props = Effect.sync(() => ({
  engine: "NitroUI · no React",
  initialDark: makeAppearance().getColorScheme() === "dark",
  mono: monoFor("ios"),
}))

NitroApp.register(NitroApp.mount(App, props).pipe(Layer.provide(applyScheme)))
