import { relative } from "node:path"
import { Result } from "effect"
import ts from "typescript"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"
import type { Watched } from "src/watch/watch"

/** How diagnostics are printed: with color and the code they point at, or one line each. */
export interface FormatOptions {
  readonly pretty: boolean
  readonly currentDirectory: string
}

/** Prints diagnostics as tsc does, followed by tsc's summary of what it found. */
export function formatDiagnostics(
  diagnostics: ReadonlyArray<ts.Diagnostic>,
  options: FormatOptions,
) {
  return print(diagnostics, options) + summary(diagnostics, options)
}

/**
 * tsc's summary of what it found: how many errors, and where, as in "Found 2 errors in the same
 * file, starting at: src/page.tsx:12". Pretty, a table of the files follows when there is more
 * than one, as tsc prints it. Plain, tsc prints no summary, and this prints the same line.
 */
export function summary(
  diagnostics: ReadonlyArray<ts.Diagnostic>,
  options: FormatOptions = { pretty: false, currentDirectory: process.cwd() },
) {
  const errors = diagnostics.filter(isError)
  if (errors.length === 0) {
    return ""
  }
  const files = filesInError(errors, options)
  const line = `\n${found(errors.length, files)}\n`
  return options.pretty && files.length > 1 ? `${line}\n${table(files)}` : line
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
      return `${outcome.failure.message}\n\n[${time}] ${watching(1)}\n`
    }
    const { diagnostics } = outcome.success
    const printed = print(diagnostics, options)
    // Pretty, each diagnostic is already followed by an empty line.
    const gap = printed === "" || options.pretty ? "" : "\n"
    return `${printed}${gap}[${time}] ${watching(diagnostics.filter(isError).length)}\n`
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
  if (!options.pretty) {
    return ts.formatDiagnostics(diagnostics, host)
  }
  // tsc reports each diagnostic on its own, followed by an empty line.
  return diagnostics
    .map((diagnostic) => `${ts.formatDiagnosticsWithColorAndContext([diagnostic], host)}\n`)
    .join("")
}

/** A file with errors in it, as tsc's summary names it: where its first error is, and how many. */
interface FileInError {
  readonly reference: string
  readonly errors: number
}

// The files the errors are in, in the order of their first errors.
function filesInError(
  errors: ReadonlyArray<ts.Diagnostic>,
  options: FormatOptions,
): ReadonlyArray<FileInError> {
  const files = new Map<ts.SourceFile, { readonly start: number; readonly errors: number }>()
  for (const { file, start = 0 } of errors) {
    if (file === undefined) {
      continue
    }
    const seen = files.get(file)
    files.set(file, { start: seen?.start ?? start, errors: (seen?.errors ?? 0) + 1 })
  }
  return [...files].map(([file, { start, errors }]) => ({
    reference: reference(file, start, options),
    errors,
  }))
}

// A place in a file as tsc's summary writes it: the path from the current directory, and the line,
// in grey when pretty.
function reference(file: ts.SourceFile, start: number, options: FormatOptions) {
  const path = relative(options.currentDirectory, file.fileName).replaceAll("\\", "/")
  const line = `:${file.getLineAndCharacterOfPosition(start).line + 1}`
  return options.pretty ? `${path}\u001b[90m${line}\u001b[0m` : `${path}${line}`
}

// tsc's line for what it found: "Found 1 error in src/page.tsx:12", "Found 2 errors in the same
// file, starting at: src/page.tsx:12", "Found 3 errors in 2 files.", or, for errors in no file,
// "Found 2 errors."
function found(errors: number, files: ReadonlyArray<FileInError>) {
  const [first] = files
  if (first === undefined) {
    return `Found ${plural(errors, "error")}.`
  }
  if (errors === 1) {
    return `Found 1 error in ${first.reference}`
  }
  if (files.length === 1) {
    return `Found ${errors} errors in the same file, starting at: ${first.reference}`
  }
  return `Found ${errors} errors in ${files.length} files.`
}

// tsc's table of the files in error, after a pretty summary: how many errors each has, and where
// the first one is.
function table(files: ReadonlyArray<FileInError>) {
  const heading = "Errors"
  const width = Math.max(heading.length, ...files.map(({ errors }) => `${errors}`.length))
  const rows = files.map(
    ({ errors, reference }) => `${`${errors}`.padStart(width)}  ${reference}\n`,
  )
  return `${" ".repeat(width - heading.length)}${heading}  Files\n${rows.join("")}`
}

// What tsc --watch prints once a check finishes, which a tsc-watch problem matcher waits for. It
// names no files, unlike the summary.
const watching = (errors: number) => `Found ${plural(errors, "error")}. Watching for file changes.`

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`

/** A diagnostic that fails the check, rather than a warning or a suggestion. */
export const isError = (diagnostic: ts.Diagnostic) =>
  diagnostic.category === ts.DiagnosticCategory.Error
