import { toSource } from "@priemskiyyy/effect-ui-tsx-check/translate"
import type ts from "typescript"
import type { CheckedCode } from "src/language/language"

/** The checked code of a file the plugin reads translated, or nothing for any other file. */
export type Checked = (fileName: string) => CheckedCode | undefined

type Located = ts.Diagnostic | ts.DiagnosticRelatedInformation

// Volar puts a file's translation after the file's text, blanked to spaces. A position in the file
// is then a position in what TypeScript checked, on the same line, and its translation follows.
const translated = (code: CheckedCode, position: number) => position - code.text.length

/**
 * Moves a diagnostic TypeScript reported on a file's translation to where it was written, as
 * effect-ui-tsx-check does: copied text maps position for position, and written code maps to the
 * tag it came from. A diagnostic in code that came from nowhere, such as an added import, is placed
 * at the start of the file. Related locations are moved the same way.
 */
export function written<D extends ts.Diagnostic>(diagnostic: D, checked: Checked): D {
  const moved = move(diagnostic, checked)
  const related = diagnostic.relatedInformation
  if (!related) {
    return moved
  }
  return { ...moved, relatedInformation: related.map((info) => move(info, checked)) }
}

function move<D extends Located>(diagnostic: D, checked: Checked): D {
  const code = diagnostic.file && checked(diagnostic.file.fileName)
  if (!code || diagnostic.start === undefined) {
    return diagnostic
  }
  const range = toSource(code.translation.mappings, {
    start: translated(code, diagnostic.start),
    length: diagnostic.length ?? 0,
  })
  return { ...diagnostic, start: range?.start ?? 0, length: range?.length ?? 0 }
}

/**
 * Whether a suggestion is about text the translation copied. One about code the checker wrote, such
 * as a props parameter it added, is not one the file's author can act on.
 */
export function isAboutCopiedText(diagnostic: ts.DiagnosticWithLocation, code: CheckedCode) {
  const position = translated(code, diagnostic.start)
  return code.translation.mappings.some(
    (mapping) =>
      mapping._tag === "Copy" &&
      position >= mapping.generatedStart &&
      position < mapping.generatedStart + mapping.length,
  )
}
