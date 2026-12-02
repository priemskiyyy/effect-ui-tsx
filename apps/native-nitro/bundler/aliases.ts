import { realpathSync } from "node:fs"
import { dirname, join } from "node:path"

// The app's module aliases, as a rolldown plugin that NitroUI's bundler runs first (see
// preload.ts):
//
// - `@effect/ui-native/kit` resolves to src/kit, the kit's real modules without the three that
//   reach React Native. effect-ui-tsx's `effect-ui-tsx/native/kit` imports it, so its
//   `<Pressable>` and `<SafeArea>` run unchanged, drawn by this app's host.
// - `effect`, `@effect/ui` and `@effect/ui-native` resolve as effect-ui-tsx resolves them, from
//   any package, so the bundle holds one copy of each, however pnpm linked the packages.
// - `import.meta.env` (or `import.meta?.env`) becomes `undefined`, which Hermes can parse.

const app = join(dirname(new URL(import.meta.url).pathname), "..")
const kit = join(app, "src/kit/index.ts")
const effectUiTsx = join(realpathSync(join(app, "node_modules/effect-ui-tsx")), "package.json")
const shared = /^(effect|@effect\/ui|@effect\/ui-native)(\/|$)/

interface ResolveContext {
  resolve(
    source: string,
    importer: string,
    options: Readonly<Record<string, unknown>>,
  ): Promise<unknown>
}

export const aliases = {
  name: "effect-ui-tsx-nitro-aliases",
  async resolveId(
    this: ResolveContext,
    source: string,
    importer: string | undefined,
    options: Readonly<Record<string, unknown>>,
  ) {
    if (source === "@effect/ui-native/kit") {
      return kit
    }
    if (importer !== undefined && shared.test(source)) {
      return this.resolve(source, effectUiTsx, { ...options, skipSelf: true })
    }
    return null
  },
  // Hermes has no `import.meta`. Effect's ConfigProvider.fromEnv spreads `import.meta?.env`,
  // which an app on the phone has none of. The replacement keeps each column where it was, so
  // `map: null` keeps the source map.
  transform: {
    filter: { code: /import\.meta\??\.env/ },
    handler: (code: string) => ({
      code: code.replaceAll(/import\.meta\??\.env/g, (found) => "undefined".padEnd(found.length)),
      map: null,
    }),
  },
}
