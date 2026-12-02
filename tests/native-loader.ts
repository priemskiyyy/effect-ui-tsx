// React Native's sources are Flow, which Node can't read, and Effect UI's native kit imports a few.
// @effect/ui-native's test loader strips the types as Node loads them, as its Vitest plugin does,
// so native components run on TestHost under node:test.
import { registerHooks } from "node:module"
import { join } from "node:path"

const loader = import.meta.resolve("@effect/ui-native/node/internal/vitest")
const options = new URLSearchParams({
  platform: "ios",
  root: process.cwd(),
  cache: join(process.cwd(), ".cache", "ui-native"),
})
await import(`${loader}?${options}`)

// React Native's asset registry is CommonJS that Node can't take named imports from, which Vite's
// interop hides. The kit's images register and read their assets through this one instead.
const registry = new URL("./native-asset-registry.ts", import.meta.url).href
registerHooks({
  resolve: (specifier, context, next) =>
    specifier === "react-native/asset-registry"
      ? { url: registry, shortCircuit: true }
      : next(specifier, context),
})
