import ts from "typescript"
import type { Mapping } from "src/mapping/mapping"
import { jsxSourceOf } from "src/predicates/sources"
import { namesFor } from "src/translate/names"
import { Translator } from "src/translate/translator"
import { Writer } from "src/translate/writer"

/** A source file as the checker reads it, and where each piece of it came from. */
export interface Translation {
  readonly code: string
  readonly mappings: ReadonlyArray<Mapping>
  /**
   * The namespace the translation imports the checked JSX types as, when it translated an element.
   * TypeScript writes it before those types, as in `__jsx.ActionMessage`, where the file as
   * written names no such namespace.
   */
  readonly namespace: string | undefined
}

const unchanged = (text: string): Translation => ({
  code: text,
  mappings: [{ _tag: "Copy", sourceStart: 0, generatedStart: 0, length: text.length }],
  namespace: undefined,
})

/**
 * Translates a project file into what the checker reads. Its imports of effect-ui-tsx name the
 * checked entry points. If its JSX is effect-ui-tsx's, by the file's pragma or the project's
 * `jsxImportSource`, each element becomes a call that TypeScript can follow: it carries what it
 * requires, and its handlers are checked against their feature's message. Line N of the result is
 * line N of the file. A file with nothing to translate is returned as it is.
 */
export function translate(
  fileName: string,
  text: string,
  options: ts.CompilerOptions = {},
): Translation {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, kind)
  // TypeScript records parser diagnostics on the SourceFile but omits them from its declaration.
  const { parseDiagnostics } = source as ts.SourceFile & {
    parseDiagnostics: ReadonlyArray<ts.DiagnosticWithLocation>
  }
  // A file that does not parse keeps its JSX, so TypeScript reports its syntax errors where they
  // are. Its imports are still read as checked, so the files that import it keep their types.
  const jsx = parseDiagnostics.length === 0 ? jsxSourceOf(fileName, text, options) : undefined
  const translator = new Translator(source, new Writer(text), namesFor(text), jsx)
  translator.emit(source)
  if (!translator.changed) {
    return unchanged(text)
  }
  translator.finish()
  return { ...translator.writer.result(), namespace: translator.namespace }
}
