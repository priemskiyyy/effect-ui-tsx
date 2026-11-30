import { NodeFileSystem } from "@effect/platform-node"
import { Effect } from "effect"
import { compileFeatureEffect, type Compilation } from "src/feature/compile"

export { InvalidLayoutException } from "src/exceptions/InvalidLayoutException"
export { InvalidSourceException } from "src/exceptions/InvalidSourceException"
export { OutputConflictException } from "src/exceptions/OutputConflictException"
export { compileFeatureEffect, type Compilation, type CompileError } from "src/feature/compile"

/** Compiles one feature directory on the Node file system. Rejects with a `CompileError`. */
export function compileFeature(directory: string): Promise<Compilation> {
  return Effect.runPromise(Effect.provide(compileFeatureEffect(directory), NodeFileSystem.layer))
}
