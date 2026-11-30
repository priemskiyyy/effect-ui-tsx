import { NodeFileSystem } from "@effect/platform-node"
import { Effect } from "effect"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { transform, type Plugin, type PluginBuild } from "esbuild"
import { discoverFeatures } from "src/feature/discover"
import { featureLayout, generatedExtension } from "src/feature/layout"
import { isInvalidSource } from "src/predicates/exceptions"
import { isInside } from "src/predicates/paths"
import { featureWatcher, type FeatureRevision } from "src/watch/watcher"

const defaultExtensions = [".tsx", ".ts", ".jsx", ".js", ".css", ".json"]
/**
 * Compiles effect-ui-tsx features for esbuild. With no argument it finds every feature below the
 * working directory.
 */
export function effectUiTsx(features?: ReadonlyArray<string>) {
  return {
    name: "effect-ui-tsx",
    setup(
      build: Pick<PluginBuild, "initialOptions" | "onStart" | "onResolve" | "onLoad" | "onEnd">,
    ) {
      const options = build.initialOptions
      options.resolveExtensions = [
        generatedExtension,
        ...(options.resolveExtensions ?? defaultExtensions),
      ]
      const base = options.absWorkingDir ?? process.cwd()
      const roots = [
        ...new Set(features?.map((feature) => resolve(base, feature)) ?? discoverFeatures(base)),
      ]
      const watchers = roots.map(featureWatcher)
      // An empty injected module gives every build graph a place to register feature watches.
      const inject = options.inject ?? []
      const watchId = "effect-ui-tsx:watch/" + inject.length
      const watchFilter = new RegExp("^" + watchId + "$")
      options.inject = [...inject, watchId]
      let watched: FeatureRevision[] = []
      build.onResolve({ filter: watchFilter }, () => ({
        path: watchId,
        namespace: watchId,
        sideEffects: false,
      }))
      build.onLoad({ filter: /.*/, namespace: watchId }, () => ({
        contents: "",
        loader: "js",
        watchFiles: watched.flatMap((revision) => revision.watchFiles),
        watchDirs: watched.flatMap((revision) => revision.watchDirs),
      }))
      const dependencies = new Map<string, FeatureRevision>()
      const pending = new Set<Extract<FeatureRevision, { _tag: "Failed" }>>()
      function diagnostic({ error }: Extract<FeatureRevision, { _tag: "Failed" }>) {
        if (isInvalidSource(error)) {
          const { location } = error
          const column = Buffer.byteLength(location.lineText.slice(0, location.column))
          return { text: error.message, location: { ...location, column } }
        }
        return { text: error.message }
      }
      build.onStart(async () => {
        const revisions = await Effect.runPromise(
          Effect.all(watchers).pipe(Effect.provide(NodeFileSystem.layer)),
        )
        watched = revisions
        dependencies.clear()
        pending.clear()
        for (const [i, revision] of revisions.entries()) {
          if (revision._tag === "Failed") {
            pending.add(revision)
            for (const path of [...revision.watchFiles, featureLayout(roots[i]).module]) {
              dependencies.set(path, revision)
            }
            continue
          }
          const { outputs, viewPath } = revision.compilation
          for (const path of [...outputs, viewPath]) {
            dependencies.set(path, revision)
          }
        }
      })
      // A feature's TSX uses this package's JSX whatever the application's own JSX setting is.
      const featureJsx = async (path: string) => {
        const { code } = await transform(await readFile(path, "utf8"), {
          loader: "tsx",
          jsx: "automatic",
          jsxDev: options.jsxDev ?? false,
          jsxImportSource: "effect-ui-tsx",
          sourcefile: path,
          sourcemap: "inline",
        })
        return code
      }
      build.onLoad({ filter: /\.tsx?$/, namespace: "file" }, async ({ path }) => {
        const revision = dependencies.get(path)
        if (!revision) {
          // Any other TSX file inside a feature holds views of it too.
          if (!path.endsWith(".tsx") || !roots.some((root) => isInside(root)(path))) {
            return
          }
          return { contents: await featureJsx(path), loader: "js" }
        }
        const { watchFiles, watchDirs } = revision
        if (revision._tag === "Failed") {
          pending.delete(revision)
          return { errors: [diagnostic(revision)], watchFiles, watchDirs }
        }
        if (path === revision.compilation.viewPath) {
          return { contents: await featureJsx(path), loader: "js", watchFiles, watchDirs }
        }
        return { contents: await readFile(path, "utf8"), loader: "ts", watchFiles, watchDirs }
      })
      build.onEnd(() => ({ errors: [...pending].map(diagnostic) }))
    },
  } satisfies Plugin
}
