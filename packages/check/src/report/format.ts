import ts from "typescript"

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
  const host: ts.FormatDiagnosticsHost = {
    getCurrentDirectory: () => options.currentDirectory,
    getCanonicalFileName: (fileName) => fileName,
    getNewLine: () => "\n",
  }
  const printed = options.pretty
    ? ts.formatDiagnosticsWithColorAndContext(diagnostics, host)
    : ts.formatDiagnostics(diagnostics, host)
  return printed + summary(diagnostics)
}

/** tsc's summary line: how many errors were found, and in how many files. */
export function summary(diagnostics: ReadonlyArray<ts.Diagnostic>) {
  const errors = diagnostics.filter(isError)
  const files = new Set(errors.flatMap((diagnostic) => diagnostic.file?.fileName ?? []))
  if (errors.length === 0) {
    return ""
  }
  const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`
  return files.size <= 1
    ? `\nFound ${plural(errors.length, "error")}.\n`
    : `\nFound ${plural(errors.length, "error")} in ${plural(files.size, "file")}.\n`
}

/** A diagnostic that fails the check, rather than a warning or a suggestion. */
export const isError = (diagnostic: ts.Diagnostic) =>
  diagnostic.category === ts.DiagnosticCategory.Error
