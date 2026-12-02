// The app's entry: NitroUI's runtime first, then App mounted on each window NitroUI opens, drawn
// by this app's Effect UI host. There is no React in the bundle.
import "nitro-ui-runtime"
import "nitro-networking/installNetworkingGlobals"
import { Effect, Layer } from "effect"
import { App } from "./App.tsx"
import * as NitroApp from "./host/app.ts"
import { ApplyScheme, systemIsDark } from "./scheme.ts"

NitroApp.register(
  NitroApp.mount(
    App,
    Effect.sync(() => ({ engine: "NitroUI · no React", initialDark: systemIsDark() })),
  ).pipe(Layer.provide(ApplyScheme.nitro)),
)
