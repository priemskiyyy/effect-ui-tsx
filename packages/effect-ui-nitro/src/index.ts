// Effect UI on NitroUI: an app mounted on each window NitroUI opens, drawn by NitroUI's native
// views with no React.
//
//   import * as NitroApp from "effect-ui-nitro"
//
//   NitroApp.register(NitroApp.mount(App, { engine: "NitroUI" }))
//
// The kit is `effect-ui-nitro/kit`, which an app's `@effect/ui-native/kit` imports resolve to
// once its bunfig.toml preloads `effect-ui-nitro/bundler` (see bundler/preload.ts).
export { mount, register, Surface } from "./app.ts"
export { makeAppearance, type Appearance } from "./nitro.ts"
