import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { plugin } from "bun"

// NitroUI's bundler takes no plugins from an app, so this file adds aliases.ts to its plugins as
// Bun loads the bundler's source. An app preloads it from its bunfig.toml, which Bun reads for each
// `bun` process in the app's folder, including the dev server `nitro-ui start` spawns:
//
//   preload = ["./node_modules/effect-ui-nitro/bundler/preload.ts"]
//
// If NitroUI changes the lines this looks for, it fails loudly rather than bundle without them.

const aliases = fileURLToPath(new URL("./aliases.ts", import.meta.url))

const anchors: ReadonlyArray<readonly [file: string, anchor: string, replacement: string]> = [
  ["/src/dev.ts", "plugins: [clientRuntime,", "plugins: [__aliases, clientRuntime,"],
  ["/src/buildOptions.ts", "plugins: [...compiler,", "plugins: [__aliases, ...compiler,"],
]

plugin({
  name: "effect-ui-tsx-nitro-aliases",
  setup(build) {
    build.onLoad({ filter: /nitro-ui-bundler\/src\/(dev|buildOptions)\.ts$/ }, ({ path }) => {
      const [file, anchor, replacement] = anchors.find(([file]) => path.endsWith(file))!
      const source = readFileSync(path, "utf8")
      if (!source.includes(anchor)) {
        throw new Error(
          `NitroUI's bundler changed: ${file} has no "${anchor}" (bundler/preload.ts)`,
        )
      }
      const contents = `import { aliases as __aliases } from ${JSON.stringify(aliases)}\n${source.replace(anchor, replacement)}`
      return { contents, loader: "ts" }
    })
  },
})
