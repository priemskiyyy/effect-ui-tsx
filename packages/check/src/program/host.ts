import ts from "typescript"
import { isProjectSource } from "src/predicates/sources"
import { translate, type Translation } from "src/translate/translate"

/** A file the checker translated: its own text, and the translation TypeScript checked. */
export interface Translated {
  readonly text: string
  readonly translation: Translation
}

/**
 * A compiler host that gives TypeScript each of the project's own files as the checker translates
 * it: imports of effect-ui-tsx name its checked types, and effect-ui-tsx JSX is a call TypeScript
 * can follow. It records each translation, so diagnostics can be mapped back to the file as it was
 * written.
 */
export function checkedHost(options: ts.CompilerOptions) {
  const translated = new Map<string, Translated>()
  const host = ts.createCompilerHost(options, true)
  const getSourceFile = host.getSourceFile
  host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
    const text = isProjectSource(fileName) ? host.readFile(fileName) : undefined
    const translation = text === undefined ? undefined : translate(fileName, text, options)
    if (text === undefined || translation === undefined || translation.code === text) {
      return getSourceFile(fileName, languageVersion, onError, shouldCreate)
    }
    translated.set(fileName, { text, translation })
    return ts.createSourceFile(fileName, translation.code, languageVersion)
  }
  return { host, translated: translated as ReadonlyMap<string, Translated> }
}
