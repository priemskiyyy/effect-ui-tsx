import { dirname, join } from "node:path"

// What NitroUI's bundler needs to bundle an Effect UI app, as a rolldown plugin that it runs first
// (see preload.ts):
//
// - `@effect/ui-native/kit` resolves to this package's kit: the kit's own modules, with the few
//   that reach into React Native replaced (see src/kit). The app's imports, and effect-ui-tsx's
//   `effect-ui-tsx/native/kit`, get it unchanged otherwise.
// - `import.meta.env` (or `import.meta?.env`) becomes `undefined`, which Hermes can parse.
//   Effect's ConfigProvider.fromEnv reads it, and an app on the phone has none.

const kit = join(dirname(new URL(import.meta.url).pathname), "..", "src", "kit", "index.ts")

export const aliases = {
  name: "effect-ui-nitro",
  resolveId(source: string) {
    return source === "@effect/ui-native/kit" ? kit : null
  },
  // The replacement keeps each column where it was, so `map: null` keeps the source map.
  transform: {
    filter: { code: /import\.meta\??\.env/ },
    handler: (code: string) => ({
      code: code.replaceAll(/import\.meta\??\.env/g, (found) => "undefined".padEnd(found.length)),
      map: null,
    }),
  },
}
