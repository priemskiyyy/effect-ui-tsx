import { createLanguageServicePlugin } from "@volar/typescript/lib/quickstart/createLanguageServicePlugin.js"
import type ts from "typescript"
import { WrittenFormatting } from "src/formatting/formatting"
import { checkedCodeOf, checkedLanguage } from "src/language/language"
import { usesEffectUiTsx } from "src/project/project"
import { checkedService } from "src/service/service"

const volar = createLanguageServicePlugin((typescript, info) => {
  // The language service as TypeScript made it, before Volar maps positions through it.
  const raw = info.languageService
  return {
    languagePlugins: [checkedLanguage(typescript, () => info.project.getCompilerOptions())],
    setup(language) {
      const checked = (fileName: string) =>
        checkedCodeOf(language.scripts.get(fileName)?.generated?.root)
      const formatting = new WrittenFormatting(typescript)
      info.languageService = checkedService(info.languageService, raw, checked, formatting)
    },
  }
})

// Set on a project's language service host once a copy of the plugin reads the project. The same
// project can load it twice, from its tsconfig and from an editor extension that bundles its own
// copy, which a check of one copy's own would not see.
const applied = Symbol.for("effect-ui-tsx-typescript-plugin")

/**
 * The TypeScript language service plugin. tsserver loads it by the package's name from the
 * `plugins` of a tsconfig, or from an editor extension for every project, and the editor then reads
 * each file of a project that uses effect-ui-tsx the way effect-ui-tsx-check does, with each
 * diagnostic where the CLI reports it. Any other project is left as it is.
 */
export const plugin: ts.server.PluginModuleFactory = (modules) => {
  const module = volar(modules)
  const create = (info: ts.server.PluginCreateInfo) => {
    const host = info.languageServiceHost
    if (Reflect.get(host, applied) === true || !usesEffectUiTsx(modules.typescript, info.project)) {
      return info.languageService
    }
    Reflect.set(host, applied, true)
    return module.create(info)
  }
  return { ...module, create }
}
