import { Effect } from "effect"
import ts from "typescript"
import type { ConfigException } from "src/exceptions/ConfigException"
import { readConfig } from "src/program/config"
import { sourceDiagnostics } from "src/program/diagnostics"
import { checkedHost } from "src/program/host"

/** What checking a project found. */
export interface CheckResult {
  /** Every diagnostic, at its place in the files as they were written. */
  readonly diagnostics: ReadonlyArray<ts.Diagnostic>
  /** The views the checker translated. */
  readonly translated: ReadonlyArray<string>
}

/** Every way checking a project can fail, rather than report what it found. */
export type CheckError = ConfigException

const createProgram = Effect.fn("check.createProgram")(function* (config: ts.ParsedCommandLine) {
  const { host, translated } = checkedHost(config.options)
  // A referenced project is read from its sources, as part of this program.
  const program = ts.createProgram({ rootNames: config.fileNames, options: config.options, host })
  yield* Effect.annotateCurrentSpan({ files: config.fileNames.length, views: translated.size })
  return { program, translated }
})

/**
 * Type-checks a project as `tsc -p` does, with each effect-ui-tsx view read the way TypeScript reads
 * builder code: what a view requires and what its handlers send are inferred through its JSX.
 * Diagnostics are reported at their place in the files as they were written.
 */
export const checkProjectEffect: (project: string) => Effect.Effect<CheckResult, CheckError> =
  Effect.fn("check.project")(function* (project: string) {
    const config = yield* readConfig(project)
    const { program, translated } = yield* createProgram(config)
    const diagnostics = sourceDiagnostics(ts.getPreEmitDiagnostics(program), translated)
    return { diagnostics, translated: [...translated.keys()] }
  })
