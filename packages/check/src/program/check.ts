import { Effect } from "effect"
import type ts from "typescript"
import { Engine } from "src/engine/Engine"
import type { ConfigException } from "src/exceptions/ConfigException"
import type { EngineException } from "src/exceptions/EngineException"
import { sourceDiagnostics } from "src/program/diagnostics"

/** What checking a project found. */
export interface CheckResult {
  /** Every diagnostic, at its place in the files as they were written. */
  readonly diagnostics: ReadonlyArray<ts.Diagnostic>
  /** The views the checker translated. */
  readonly translated: ReadonlyArray<string>
  /** The version of TypeScript that checked the project. */
  readonly typescript: string
}

/** Every way checking a project can fail, rather than report what it found. */
export type CheckError = ConfigException | EngineException

/**
 * Type-checks a project as `tsc -p` does, with each effect-ui-tsx view read the way TypeScript reads
 * builder code: what a view requires and what its handlers send are inferred through its JSX.
 * Diagnostics are reported at their place in the files as they were written. The `Engine` is the
 * TypeScript that checks it, which `engineFor` finds for a project.
 */
export const checkProjectEffect: (
  project: string,
) => Effect.Effect<CheckResult, ConfigException, Engine> = Effect.fn("check.project")(function* (
  project: string,
) {
  const engine = yield* Engine
  const { diagnostics, translated } = yield* engine.check(project)
  return {
    diagnostics: sourceDiagnostics(diagnostics, translated),
    translated: [...translated.keys()],
    typescript: engine.version,
  }
})
