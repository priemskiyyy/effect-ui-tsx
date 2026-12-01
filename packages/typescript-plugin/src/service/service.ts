import type ts from "typescript"
import { isAboutCopiedText, written, type Checked } from "src/diagnostics/diagnostics"
import type { WrittenFormatting } from "src/formatting/formatting"

/**
 * The language service of a project read the way effect-ui-tsx-check reads it. `service` is the one
 * Volar maps positions through, and `raw` the one TypeScript made, which reports on translations.
 * For each file the plugin reads:
 *
 * - diagnostics are moved by the checker's own mapping, so each one is where the CLI reports it
 * - a translated file is formatted as it was written
 *
 * Every other feature, and every other file, is the service's own.
 */
export function checkedService(
  service: ts.LanguageService,
  raw: ts.LanguageService,
  checked: Checked,
  formatting: WrittenFormatting,
): ts.LanguageService {
  // The file's formatter, where its translation is not its own text.
  const formatter = (fileName: string) => {
    const code = checked(fileName)
    if (!code || code.translation.code === code.text) {
      return service
    }
    return formatting.of(fileName, code.text)
  }
  const overrides: Partial<ts.LanguageService> = {
    getSyntacticDiagnostics: (fileName) =>
      checked(fileName)
        ? raw.getSyntacticDiagnostics(fileName).map((diagnostic) => written(diagnostic, checked))
        : service.getSyntacticDiagnostics(fileName),
    getSemanticDiagnostics: (fileName) =>
      checked(fileName)
        ? raw.getSemanticDiagnostics(fileName).map((diagnostic) => written(diagnostic, checked))
        : service.getSemanticDiagnostics(fileName),
    getSuggestionDiagnostics: (fileName) => {
      const code = checked(fileName)
      if (!code) {
        return service.getSuggestionDiagnostics(fileName)
      }
      return raw
        .getSuggestionDiagnostics(fileName)
        .filter((diagnostic) => isAboutCopiedText(diagnostic, code))
        .map((diagnostic) => written(diagnostic, checked))
    },
    getFormattingEditsForDocument: (fileName, options) =>
      formatter(fileName).getFormattingEditsForDocument(fileName, options),
    getFormattingEditsForRange: (fileName, start, end, options) =>
      formatter(fileName).getFormattingEditsForRange(fileName, start, end, options),
    getFormattingEditsAfterKeystroke: (fileName, position, key, options) =>
      formatter(fileName).getFormattingEditsAfterKeystroke(fileName, position, key, options),
  }
  return new Proxy(service, {
    get: (target, property, receiver) =>
      Object.hasOwn(overrides, property)
        ? Reflect.get(overrides, property)
        : Reflect.get(target, property, receiver),
  })
}
