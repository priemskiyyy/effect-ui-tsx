import ts from "typescript"
import { toSource } from "src/mapping/mapping"
import type { Translated } from "src/program/translations"

/**
 * Moves diagnostics from the translations TypeScript checked back to the files as they were
 * written: the file, the position and the related locations. A diagnostic in code the checker
 * added, which has no source, is placed at the start of the file.
 */
export function sourceDiagnostics(
  diagnostics: ReadonlyArray<ts.Diagnostic>,
  translated: ReadonlyMap<string, Translated>,
) {
  const written = new Map<string, ts.SourceFile>()
  const writtenFile = (fileName: string, text: string) => {
    let file = written.get(fileName)
    if (!file) {
      file = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)
      written.set(fileName, file)
    }
    return file
  }
  const move = <D extends ts.Diagnostic | ts.DiagnosticRelatedInformation>(diagnostic: D): D => {
    const entry = diagnostic.file && translated.get(diagnostic.file.fileName)
    if (!diagnostic.file || !entry) {
      return diagnostic
    }
    const range =
      diagnostic.start === undefined
        ? undefined
        : (toSource(entry.translation.mappings, {
            start: diagnostic.start,
            length: diagnostic.length ?? 0,
          }) ?? { start: 0, length: 0 })
    return {
      ...diagnostic,
      file: writtenFile(diagnostic.file.fileName, entry.text),
      start: range?.start,
      length: range?.length,
    }
  }
  return diagnostics.map((diagnostic): ts.Diagnostic => {
    const moved = move(diagnostic)
    return diagnostic.relatedInformation
      ? { ...moved, relatedInformation: diagnostic.relatedInformation.map(move) }
      : moved
  })
}
