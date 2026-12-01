import type ts from "typescript"

/**
 * TypeScript's formatting of files as they were written. A translated file's own formatting would
 * be its translation's, so it is formatted here, by a language service that only parses: each file
 * is formatted on its own, with nothing to resolve or check.
 */
export class WrittenFormatting {
  private readonly texts = new Map<string, { readonly text: string; readonly version: number }>()
  /** What the service reads: the files given to `of`, and nothing else. */
  readonly host: ts.LanguageServiceHost
  readonly service: ts.LanguageService

  constructor(typescript: typeof ts) {
    const { texts } = this
    this.host = {
      getCompilationSettings: () => ({}),
      getScriptFileNames: () => [...texts.keys()],
      getScriptVersion: (fileName) => String(texts.get(fileName)?.version),
      getScriptSnapshot: (fileName) => {
        const entry = texts.get(fileName)
        return entry && typescript.ScriptSnapshot.fromString(entry.text)
      },
      getCurrentDirectory: () => "/",
      getDefaultLibFileName: () => "/lib.d.ts",
      fileExists: (fileName) => texts.has(fileName),
      readFile: (fileName) => texts.get(fileName)?.text,
    }
    this.service = typescript.createLanguageService(
      this.host,
      undefined,
      typescript.LanguageServiceMode.Syntactic,
    )
  }

  /** The service, reading the file as it is now written. */
  of(fileName: string, text: string): ts.LanguageService {
    const entry = this.texts.get(fileName)
    if (entry?.text !== text) {
      this.texts.set(fileName, { text, version: (entry?.version ?? 0) + 1 })
    }
    return this.service
  }
}
