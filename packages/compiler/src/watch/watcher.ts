import { Effect, FileSystem, Ref } from "effect"
import { readdirSync, statSync } from "node:fs"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"
import { compileFeatureEffect, type Compilation, type CompileError } from "src/feature/compile"
import { featureLayout } from "src/feature/layout"
import { isOutputConflict } from "src/predicates/exceptions"
import { isControllerFile, isGeneratedPath } from "src/predicates/paths"

type Outcome = { _tag: "Ready"; compilation: Compilation } | { _tag: "Failed"; error: CompileError }
export type FeatureRevision = Outcome & { watchFiles: string[]; watchDirs: string[] }

type Kind = "file" | "directory"
// What each path looked like when the compiler read it. null stands for a lock that was already gone.
type Stamps = Map<string, { kind: Kind; value: ReturnType<typeof stamp> | null }>

// Nanosecond ctime also detects editor saves which preserve the original modification time.
function stamp(path: string, kind: Kind) {
  try {
    if (kind === "directory") {
      return readdirSync(path).filter(isControllerFile).sort().join("\0")
    }
    const info = statSync(path, { bigint: true, throwIfNoEntry: false })
    return info && [info.ino, info.ctimeNs, info.size].join("/")
  } catch (error) {
    // Keep a failed stat observable so restoring access invalidates the cached diagnostic.
    return String(error)
  }
}

// What a compilation leaves for the next refresh to compare.
const settle = Effect.fnUntraced(function* (
  outcome: Outcome,
  stamps: Stamps,
  read: (kind: Kind, path: string) => Effect.Effect<unknown>,
) {
  if (outcome._tag === "Ready") {
    // Generated outputs now have their committed identities.
    for (const path of stamps.keys()) {
      if (isGeneratedPath(path)) {
        yield* read("file", path)
      }
    }
    return
  }
  if (outcome._tag === "Failed") {
    if (isOutputConflict(outcome.error)) {
      const { path } = outcome.error
      // If the competing writer already released its lock, retry at the next refresh.
      stamps.set(path, { kind: "file", value: stamp(path, "file") ?? null })
    }
    return
  }
  /* c8 ignore next 2 */
  return assertUnreachable(outcome)
})

/**
 * An effect that compiles the feature when a file it last read has changed, and returns the
 * previous revision otherwise. Run it as often as needed.
 */
export function featureWatcher(root: string) {
  const latest = Ref.makeUnsafe<{ revision: FeatureRevision; stamps: Stamps } | undefined>(
    undefined,
  )
  return Effect.gen(function* () {
    const previous = yield* Ref.get(latest)
    if (
      previous &&
      [...previous.stamps].every(([path, was]) => stamp(path, was.kind) === was.value)
    ) {
      return previous.revision
    }
    const fs = yield* FileSystem.FileSystem
    const stamps: Stamps = new Map()
    // A path is stamped as it is read, so an edit made during the compilation is seen next time.
    const read = (kind: Kind, path: string) =>
      Effect.sync(() => stamps.set(path, { kind, value: stamp(path, kind) }))
    yield* read("file", featureLayout(root).declaration)
    const outcome = yield* compileFeatureEffect(root).pipe(
      Effect.provideService(FileSystem.FileSystem, {
        ...fs,
        readFileString: (path, encoding) =>
          Effect.andThen(read("file", path), fs.readFileString(path, encoding)),
        readDirectory: (path, options) =>
          Effect.andThen(read("directory", path), fs.readDirectory(path, options)),
      }),
      Effect.match({
        onFailure: (error): Outcome => ({ _tag: "Failed", error }),
        onSuccess: (compilation): Outcome => ({ _tag: "Ready", compilation }),
      }),
    )
    yield* settle(outcome, stamps, read)
    const paths = (kind: Kind) =>
      [...stamps].flatMap(([path, was]) => (was.kind === kind ? [path] : []))
    const revision = { ...outcome, watchFiles: paths("file"), watchDirs: paths("directory") }
    yield* Ref.set(latest, { revision, stamps })
    return revision
  }).pipe(Effect.withSpan("compiler.watch", { attributes: { root } }))
}
