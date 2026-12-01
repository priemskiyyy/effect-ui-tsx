import {
  isProjectSource,
  translate,
  type Mapping,
  type Translation,
} from "@priemskiyyy/effect-ui-tsx-check/translate"
import type {
  CodeInformation,
  CodeMapping,
  IScriptSnapshot,
  LanguagePlugin,
  VirtualCode,
} from "@volar/language-core"
import type { TypeScriptServiceScript } from "@volar/typescript"
import type ts from "typescript"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"

/** The language of the project's own TypeScript files, which the plugin reads translated. */
export const languageId = "effect-ui-tsx"

// What the editor offers in a file's text: everything, as in any TypeScript file.
const asWritten: CodeInformation = {
  verification: true,
  completion: true,
  semantic: true,
  navigation: true,
  structure: true,
  format: true,
}
// In the text a translation copied, everything but formatting, which would format the translation
// instead of the file.
const copied: CodeInformation = { ...asWritten, format: false }

/**
 * A file as effect-ui-tsx-check reads it: the translation TypeScript checks, and the text it was
 * translated from. The editor's features work in the text the translation copied. A file with
 * nothing to translate, or one that does not parse while it is being edited, is its own
 * translation, with every feature.
 */
export class CheckedCode implements VirtualCode {
  readonly id = "checked"
  readonly languageId: string
  readonly snapshot: IScriptSnapshot
  readonly mappings: CodeMapping[]

  constructor(
    readonly fileName: string,
    readonly text: string,
    readonly translation: Translation,
  ) {
    this.languageId = fileName.endsWith("x") ? "typescriptreact" : "typescript"
    const data = translation.code === text ? asWritten : copied
    this.mappings = translation.mappings.flatMap((mapping) => codeMapping(mapping, data))
    const { code } = translation
    this.snapshot = {
      getText: (start, end) => code.slice(start, end),
      getLength: () => code.length,
      getChangeRange: () => undefined,
    }
  }
}

/** The checked code Volar holds for a file, or nothing for a file the plugin does not read. */
export const checkedCodeOf = (root: VirtualCode | undefined) =>
  root instanceof CheckedCode ? root : undefined

// Copied text maps position for position. Code the checker wrote has none of the editor's
// features: a diagnostic in it is moved to the tag it came from, as the CLI moves it.
function codeMapping(mapping: Mapping, data: CodeInformation): CodeMapping[] {
  if (mapping._tag === "Copy") {
    return [
      {
        sourceOffsets: [mapping.sourceStart],
        generatedOffsets: [mapping.generatedStart],
        lengths: [mapping.length],
        data,
      },
    ]
  }
  if (mapping._tag === "Span") {
    return []
  }
  /* c8 ignore next 2 */
  return assertUnreachable(mapping)
}

/** A Volar language, with what Volar's TypeScript plugin reads of it. */
export type CheckedLanguage = LanguagePlugin<string, CheckedCode> & {
  readonly typescript: {
    readonly extraFileExtensions: ts.FileExtensionInfo[]
    getServiceScript(root: VirtualCode): TypeScriptServiceScript | undefined
  }
}

/**
 * The language Volar reads the project's own files in: each is read as its translation, with the
 * same kind and extension. Every file of the project has one, even when it is the file's own text,
 * because Volar asks again for a file's translation only once it has one: a view that stops parsing
 * while it is edited, or a new file that starts empty, is translated again as soon as it can be.
 */
export function checkedLanguage(
  typescript: typeof ts,
  options: () => ts.CompilerOptions,
): CheckedLanguage {
  return {
    getLanguageId: (fileName) => (isProjectSource(fileName) ? languageId : undefined),
    createVirtualCode(fileName, id, snapshot) {
      if (id !== languageId) {
        return undefined
      }
      const text = snapshot.getText(0, snapshot.getLength())
      return new CheckedCode(fileName, text, translate(fileName, text, options()))
    },
    typescript: {
      extraFileExtensions: [],
      getServiceScript: (root) => serviceScript(typescript, root),
    },
  }
}

function serviceScript(
  typescript: typeof ts,
  root: VirtualCode,
): TypeScriptServiceScript | undefined {
  const code = checkedCodeOf(root)
  if (!code) {
    return undefined
  }
  const { fileName } = code
  return {
    code,
    extension: fileName.slice(fileName.lastIndexOf(".")),
    scriptKind: fileName.endsWith("x") ? typescript.ScriptKind.TSX : typescript.ScriptKind.TS,
  }
}
