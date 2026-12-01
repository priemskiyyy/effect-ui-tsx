import type ts from "typescript"
import { isProjectSource } from "src/predicates/sources"
import { translate, type Translation } from "src/translate/translate"

/** A file the checker translated: its own text, and the translation TypeScript checked. */
export interface Translated {
  readonly text: string
  readonly translation: Translation
}

/**
 * The files of a project as the checker reads them. It records each translation, so diagnostics
 * can be moved back to the file as it was written.
 */
export class Translations {
  private readonly files = new Map<string, Translated>()

  /** `options` gives the project's options when a file is read. */
  constructor(private readonly options: () => ts.CompilerOptions) {}

  /** Each file read translated, by its name. */
  get translated(): ReadonlyMap<string, Translated> {
    return this.files
  }

  /**
   * What the checker reads a file as: the translation of one of the project's own files, or nothing
   * for a file it reads as it is.
   */
  read(fileName: string, text: string): string | undefined {
    if (!isProjectSource(fileName)) {
      return undefined
    }
    const translation = translate(fileName, text, this.options())
    if (translation.code === text) {
      return undefined
    }
    this.files.set(fileName, { text, translation })
    return translation.code
  }
}
