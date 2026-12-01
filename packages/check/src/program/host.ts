import ts from "typescript"
import type { Translations } from "src/program/translations"

/**
 * A compiler host that gives TypeScript each of the project's own files as the checker translates
 * it: imports of effect-ui-tsx name its checked types, and effect-ui-tsx JSX is a call TypeScript
 * can follow.
 */
export function checkedHost(options: ts.CompilerOptions, translations: Translations) {
  const host = ts.createCompilerHost(options, true)
  const getSourceFile = host.getSourceFile
  host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
    const text = host.readFile(fileName)
    const translated = text === undefined ? undefined : translations.read(fileName, text)
    if (translated === undefined) {
      return getSourceFile(fileName, languageVersion, onError, shouldCreate)
    }
    return ts.createSourceFile(fileName, translated, languageVersion)
  }
  return host
}
