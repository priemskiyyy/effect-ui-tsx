import { Effect } from "effect"
import { checkProjectEffect, type CheckResult } from "src/program/check"

export { ConfigException } from "src/exceptions/ConfigException"
export { DiagnosticsException } from "src/exceptions/DiagnosticsException"
export { toSource, type Mapping, type Range } from "src/mapping/mapping"
export { checkProjectEffect, type CheckError, type CheckResult } from "src/program/check"
export { formatDiagnostics, isError, summary, type FormatOptions } from "src/report/format"
export { translate, type Translation } from "src/translate/translate"

/** Checks the project of a tsconfig.json. Rejects with a `CheckError`. */
export function checkProject(project: string): Promise<CheckResult> {
  return Effect.runPromise(checkProjectEffect(project))
}
