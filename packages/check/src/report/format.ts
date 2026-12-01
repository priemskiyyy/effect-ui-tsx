import { Result } from "effect"
import ts from "typescript"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"
import type { Watched } from "src/watch/watch"

/** How diagnostics are printed: with color and the code they point at, or one line each. */
export interface FormatOptions {
  readonly pretty: boolean
  readonly currentDirectory: string
}

/** Prints diagnostics as tsc does, followed by tsc's summary line. */
export function formatDiagnostics(
  diagnostics: ReadonlyArray<ts.Diagnostic>,
  options: FormatOptions,
) {
  return print(diagnostics, options) + summary(diagnostics)
}

/** tsc's summary line: how many errors were found, and in how many files. */
export function summary(diagnostics: ReadonlyArray<ts.Diagnostic>) {
  return diagnostics.some(isError) ? `\n${found(diagnostics)}\n` : ""
}

/**
 * What watch mode prints, as `tsc --watch` does, so that an editor's tsc-watch problem matcher
 * reads it: when a check starts, and what it found once it finishes.
 */
export function formatWatched(event: Watched, options: FormatOptions, time: string) {
  if (event._tag === "Started") {
    return event.change
      ? `[${time}] File change detected. Starting incremental compilation...\n`
      : `[${time}] Starting compilation in watch mode...\n`
  }
  if (event._tag === "Checked") {
    const { outcome } = event
    if (Result.isFailure(outcome)) {
      return `${outcome.failure.message}\n\n[${time}] Found 1 error. Watching for file changes.\n`
    }
    const { diagnostics } = outcome.success
    const printed = print(diagnostics, options)
    return `${printed === "" ? "" : `${printed}\n`}[${time}] ${found(diagnostics)} Watching for file changes.\n`
  }
  /* c8 ignore next 2 */
  return assertUnreachable(event)
}

function print(diagnostics: ReadonlyArray<ts.Diagnostic>, options: FormatOptions) {
  const host: ts.FormatDiagnosticsHost = {
    getCurrentDirectory: () => options.currentDirectory,
    getCanonicalFileName: (fileName) => fileName,
    getNewLine: () => "\n",
  }
  return options.pretty
    ? ts.formatDiagnosticsWithColorAndContext(diagnostics, host)
    : ts.formatDiagnostics(diagnostics, host)
}

// How many errors were found, and in how many files: "Found 2 errors in 2 files.", or
// "Found 0 errors."
function found(diagnostics: ReadonlyArray<ts.Diagnostic>) {
  const errors = diagnostics.filter(isError)
  const files = new Set(errors.flatMap((diagnostic) => diagnostic.file?.fileName ?? []))
  const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`
  return files.size <= 1
    ? `Found ${plural(errors.length, "error")}.`
    : `Found ${plural(errors.length, "error")} in ${plural(files.size, "file")}.`
}

/** A diagnostic that fails the check, rather than a warning or a suggestion. */
export const isError = (diagnostic: ts.Diagnostic) =>
  diagnostic.category === ts.DiagnosticCategory.Error
