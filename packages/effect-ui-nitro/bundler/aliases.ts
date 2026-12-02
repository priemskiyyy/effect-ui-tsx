import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

// What NitroUI's bundler needs to bundle an Effect UI app, as a rolldown plugin that it runs first
// (see preload.ts):
//
// - `@effect/ui-native/kit` resolves to this package's kit: the kit's own modules, with the few
//   that reach into React Native replaced (see src/kit). The app's imports, and effect-ui-tsx's
//   `effect-ui-tsx/native/kit`, get it unchanged otherwise.
// - `react-native/asset-registry`, which the kit's `Image` reads, resolves to a registry with no
//   assets (see src/kit/asset-registry.ts).
// - `import.meta.env` (or `import.meta?.env`) becomes `undefined`, which Hermes can parse.
//   Effect's ConfigProvider.fromEnv reads it, and an app on the phone has none.

// A path, not a URL's: a folder named with a space stays as it is.
const kit = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "kit")

const resolved: Readonly<Record<string, string>> = {
  "@effect/ui-native/kit": join(kit, "index.ts"),
  "react-native/asset-registry": join(kit, "asset-registry.ts"),
}

export const aliases = {
  name: "effect-ui-nitro",
  resolveId: (source: string): string | null => resolved[source] ?? null,
  // The replacement keeps each column where it was, so `map: null` keeps the source map.
  transform: {
    filter: { code: /import\.meta\??\.env/ },
    handler: (code: string) => ({
      code: code.replaceAll(/import\.meta\??\.env/g, (found) => "undefined".padEnd(found.length)),
      map: null,
    }),
  },
}
