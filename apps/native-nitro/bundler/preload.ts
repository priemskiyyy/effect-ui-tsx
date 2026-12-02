import { readFileSync } from "node:fs"
import { plugin } from "bun"

// NitroUI's bundler takes no plugins from an app. bunfig.toml runs this file before each `bun`
// process in this folder, including the dev server `nitro-ui start` spawns, and it adds the app's
// aliases (aliases.ts) to the bundler's plugins as Bun loads the bundler's source. If NitroUI
// changes the lines this looks for, it fails loudly rather than bundling without the aliases.

const aliases = new URL("./aliases.ts", import.meta.url).pathname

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
