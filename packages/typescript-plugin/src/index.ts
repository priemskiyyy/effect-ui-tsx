import { createLanguageServicePlugin } from "@volar/typescript/lib/quickstart/createLanguageServicePlugin.js"
import { withWrittenDiagnostics } from "src/diagnostics/diagnostics"
import { checkedCodeOf, checkedLanguage } from "src/language/language"

/**
 * The TypeScript language service plugin. tsserver loads it by the package's name from the
 * `plugins` of a tsconfig, and the editor then reads each file of the project the way
 * effect-ui-tsx-check does, with each diagnostic where the CLI reports it.
 */
export const plugin = createLanguageServicePlugin((typescript, info) => {
  // The language service as TypeScript made it, before Volar maps positions through it.
  const raw = info.languageService
  return {
    languagePlugins: [checkedLanguage(typescript, () => info.project.getCompilerOptions())],
    setup(language) {
      const checked = (fileName: string) =>
        checkedCodeOf(language.scripts.get(fileName)?.generated?.root)
      info.languageService = withWrittenDiagnostics(info.languageService, raw, checked)
    },
  }
})
