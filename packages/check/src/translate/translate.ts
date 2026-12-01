import ts from "typescript"
import type { Mapping } from "src/mapping/mapping"
import { namesFor } from "src/translate/names"
import { Translator } from "src/translate/translator"
import { Writer } from "src/translate/writer"

/** A source file as the checker reads it, and where each piece of it came from. */
export interface Translation {
  readonly code: string
  readonly mappings: ReadonlyArray<Mapping>
}

const unchanged = (text: string): Translation => ({
  code: text,
  mappings: [{ _tag: "Copy", sourceStart: 0, generatedStart: 0, length: text.length }],
})

/**
 * Translates the JSX of a TSX file into calls that TypeScript can follow: each element carries what
 * it requires, and each handler is checked against its feature's message. Line N of the result is
 * line N of the file. A file without JSX, or one that does not parse, is returned as it is, so
 * TypeScript reports its syntax errors where they are.
 */
export function translate(fileName: string, text: string): Translation {
  const source = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  // TypeScript records parser diagnostics on the SourceFile but omits them from its declaration.
  const { parseDiagnostics } = source as ts.SourceFile & {
    parseDiagnostics: ReadonlyArray<ts.DiagnosticWithLocation>
  }
  if (parseDiagnostics.length > 0) {
    return unchanged(text)
  }
  const translator = new Translator(source, new Writer(text), namesFor(text))
  translator.emit(source)
  if (!translator.translated) {
    return unchanged(text)
  }
  translator.finish()
  return translator.writer.result()
}
