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

// The kit's style processors re-export React Native's: `export { default } from "react-native/…"`.
// Those compile to CommonJS whose default is under `exports.default`, which Metro and Vite unwrap
// and Node does not, so the kit's `Css` helpers would get the module instead of the function. Each
// such re-export is read with the unwrapping a bundler does.
const reexport = /^export \{ default \} from "(react-native\/[^"]+)";/
registerHooks({
  load: (url, context, next) => {
    const loaded = next(url, context)
    if (!url.includes("/@effect/ui-native/dist/") || loaded.source === undefined) {
      return loaded
    }
    const from = reexport.exec(String(loaded.source))?.[1]
    if (from === undefined) {
      return loaded
    }
    const source = `import module from "${from}"\nexport default module?.__esModule ? module.default : module\n`
    return { format: "module", source, shortCircuit: true }
  },
})
