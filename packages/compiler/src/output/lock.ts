import { Clock, Effect, FileSystem } from "effect"
import { statSync } from "node:fs"
import { OutputConflictException } from "src/exceptions/OutputConflictException"
import { featureLayout } from "src/feature/layout"

// A compilation holds its lock for milliseconds. One this old belongs to a process that was killed.
const abandonedAfterMillis = 10_000

/**
 * Holds a directory lock on a feature while it is compiled, so two writers never interleave. A
 * lock left behind by a killed process is taken over.
 */
export function withFeatureLock<A, E, R>(root: string, work: Effect.Effect<A, E, R>) {
  return Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const { lock } = featureLayout(root)
    const takeOver = Effect.gen(function* () {
      const now = yield* Clock.currentTimeMillis
      const held = statSync(lock, { throwIfNoEntry: false })?.mtimeMs ?? now
      if (now - held < abandonedAfterMillis) {
        return yield* new OutputConflictException({
          path: lock,
          message: `Compiler output is busy: ${lock}`,
        })
      }
      yield* fs.remove(lock, { recursive: true })
      return yield* fs.makeDirectory(lock)
    })
    return yield* Effect.acquireUseRelease(
      fs
        .makeDirectory(lock)
        .pipe(Effect.catchReason("PlatformError", "AlreadyExists", () => takeOver)),
      () => work,
      () => fs.remove(lock, { recursive: true }),
    )
  }).pipe(Effect.withSpan("compiler.featureLock", { attributes: { root } }))
}
