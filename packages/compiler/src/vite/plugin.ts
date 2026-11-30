import { NodeFileSystem } from "@effect/platform-node"
import { Effect } from "effect"
import { resolve } from "node:path"
import type { Plugin } from "vite"
import { discoverFeatures } from "src/feature/discover"
import { generatedExtension } from "src/feature/layout"
import { isInvalidSource } from "src/predicates/exceptions"
import { isGeneratedPath, isInside } from "src/predicates/paths"
import { featureWatcher, type FeatureRevision } from "src/watch/watcher"

// The extensions Vite resolves when a project sets none.
const defaultExtensions = [".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json"]

const pragma = "/** @jsxImportSource effect-ui-tsx */"

type Failure = Extract<FeatureRevision, { _tag: "Failed" }>

// A mistake in a feature is shown at the authored file and position when it has one.
function describe({ error }: Failure) {
  if (!isInvalidSource(error)) {
    return { message: error.message }
  }
  const { file, line, column } = error.location
  return { message: error.message, id: file, loc: { file, line, column } }
}

/**
 * Compiles effect-ui-tsx features for Vite. With no options it finds every feature below the
 * project root. It compiles them before a build, again whenever one of their files changes, and
 * makes imports of a feature's `./module` resolve to the generated module.
 */
export function effectUiTsx(options: { features?: ReadonlyArray<string> } = {}): Plugin {
  let roots: ReadonlyArray<string> = []
  let watchers: ReadonlyArray<ReturnType<typeof featureWatcher>> = []
  const isFeatureView = (id: string) =>
    id.endsWith(".tsx") && roots.some((root) => isInside(root)(id))
  const compile = () =>
    Effect.runPromise(Effect.all(watchers).pipe(Effect.provide(NodeFileSystem.layer)))
  return {
    name: "effect-ui-tsx",
    enforce: "pre",
    config(config) {
      // A hook may change the config in place. Returning the list would append it to the project's.
      config.resolve = {
        ...config.resolve,
        extensions: [generatedExtension, ...(config.resolve?.extensions ?? defaultExtensions)],
      }
    },
    configResolved(config) {
      roots =
        options.features?.map((feature) => resolve(config.root, feature)) ??
        discoverFeatures(config.root)
      watchers = roots.map(featureWatcher)
    },
    async buildStart() {
      for (const revision of await compile()) {
        for (const file of revision.watchFiles) {
          this.addWatchFile(file)
        }
        if (revision._tag === "Failed") {
          this.error(describe(revision))
        }
      }
    },
    transform(code, id) {
      // A feature's TSX uses this package's JSX whatever the project's own JSX setting is, so a
      // React application can hold features too. The comment stays on the first line, which
      // keeps every later line where it was.
      if (isFeatureView(id) && !code.includes(pragma)) {
        return { code: pragma + code, map: null }
      }
    },
    configureServer(server) {
      // An edit to an authored file recompiles its feature, and Vite reloads the rewritten module.
      const recompile = async (file: string) => {
        if (isGeneratedPath(file)) {
          return
        }

        for (const revision of await compile()) {
          if (revision._tag === "Failed") {
            server.config.logger.error(revision.error.message)
          }
        }
      }
      server.watcher.on("add", recompile).on("change", recompile).on("unlink", recompile)
    },
  }
}
