import ts from "typescript"
import { checkedSpecifier, usesEffectUiJsx } from "src/predicates/sources"
import { translate, type Translation } from "src/translate/translate"

/** A file the checker translated: its own text, and the translation TypeScript checked. */
export interface Translated {
  readonly text: string
  readonly translation: Translation
}

/**
 * A compiler host that gives TypeScript each effect-ui-tsx view as the checker translates it, and
 * resolves the project's imports of effect-ui-tsx to the types the translations are checked against.
 * It records each translation, so diagnostics can be mapped back to the file as it was written.
 */
export function checkedHost(options: ts.CompilerOptions) {
  const translated = new Map<string, Translated>()
  const host = ts.createCompilerHost(options, true)
  const cache = ts.createModuleResolutionCache(
    host.getCurrentDirectory(),
    host.getCanonicalFileName,
    options,
  )
  const getSourceFile = host.getSourceFile
  host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
    const text = host.readFile(fileName)
    if (text === undefined || !usesEffectUiJsx(fileName, text, options)) {
      return getSourceFile(fileName, languageVersion, onError, shouldCreate)
    }
    const translation = translate(fileName, text)
    translated.set(fileName, { text, translation })
    return ts.createSourceFile(
      fileName,
      translation.code,
      languageVersion,
      false,
      ts.ScriptKind.TSX,
    )
  }
  host.resolveModuleNameLiterals = (literals, containingFile, redirected, compilerOptions, file) =>
    literals.map((literal) =>
      ts.resolveModuleName(
        checkedSpecifier(literal.text, containingFile),
        containingFile,
        compilerOptions,
        host,
        cache,
        redirected,
        ts.getModeForUsageLocation(file, literal, compilerOptions),
      ),
    )
  return { host, translated: translated as ReadonlyMap<string, Translated> }
}
