import { Effect } from "effect"
import { engineFor } from "src/engine/select"
import { checkProjectEffect, type CheckResult } from "src/program/check"

export { Engine, type Found } from "src/engine/Engine"
export { engineFor } from "src/engine/select"
export { typescript6 } from "src/engine/typescript6"
export { typescript7, type TypeScript7 } from "src/engine/typescript7"
export { ConfigException } from "src/exceptions/ConfigException"
export { DiagnosticsException } from "src/exceptions/DiagnosticsException"
export { EngineException } from "src/exceptions/EngineException"
export { WatchException } from "src/exceptions/WatchException"
export { toSource, type Mapping, type Range } from "src/mapping/mapping"
export { checkProjectEffect, type CheckError, type CheckResult } from "src/program/check"
export {
  formatDiagnostics,
  formatWatched,
  isError,
  summary,
  type FormatOptions,
} from "src/report/format"
export { translate, type Translation } from "src/translate/translate"
export { watchProject, type Watched } from "src/watch/watch"

/** How to check a project. */
export interface CheckOptions {
  /** The TypeScript package to check with, found from the project: `typescript` by default. */
  readonly typescript?: string | undefined
}

/**
 * Checks the project of a tsconfig.json, with the project's TypeScript 7 when it has one and the
 * checker's TypeScript 6 otherwise. Rejects with a `CheckError`.
 */
export function checkProject(project: string, options: CheckOptions = {}): Promise<CheckResult> {
  return Effect.runPromise(
    checkProjectEffect(project).pipe(Effect.provide(engineFor(project, options.typescript))),
  )
}
