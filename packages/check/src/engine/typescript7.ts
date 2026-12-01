import { Effect, Layer, Option } from "effect"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import ts from "typescript"
import { Engine } from "src/engine/Engine"
import { ConfigException } from "src/exceptions/ConfigException"
import { isProjectSource } from "src/predicates/sources"
import { Translations } from "src/program/translations"

/** A diagnostic as TypeScript 7's API reports it. */
export interface ApiDiagnostic {
  readonly fileName?: string | undefined
  readonly pos: number
  readonly end: number
  readonly code: number
  readonly category: number
  readonly text: string
  readonly messageChain?: ReadonlyArray<ApiDiagnostic> | undefined
  readonly relatedInformation?: ReadonlyArray<ApiDiagnostic> | undefined
}
type Diagnostics = () => ReadonlyArray<ApiDiagnostic>
interface ApiProgram {
  readonly getConfigFileParsingDiagnostics: Diagnostics
  readonly getProgramDiagnostics: Diagnostics
  readonly getSyntacticDiagnostics: Diagnostics
  readonly getGlobalDiagnostics: Diagnostics
  readonly getSemanticDiagnostics: Diagnostics
  readonly getSourceFile: (file: string) => { readonly text: string } | undefined
}
interface ApiClient {
  parseConfigFile(file: string): {
    readonly options: Readonly<Record<string, unknown>>
    readonly fileNames: ReadonlyArray<string>
  }
  updateSnapshot(params: { readonly openProjects: ReadonlyArray<string> }): {
    getProject(configFileName: string): { readonly program: ApiProgram } | undefined
  }
  close(): void
}
/** What the checker uses of TypeScript 7's API, `typescript/unstable/sync`. */
export interface TypeScript7 {
  readonly API: new (options: {
    readonly cwd: string
    readonly fs: { readonly readFile: (fileName: string) => string | undefined }
  }) => ApiClient
}

const messageText = (found: ApiDiagnostic): string | ts.DiagnosticMessageChain =>
  found.messageChain && found.messageChain.length > 0 ? chain(found) : found.text

const chain = (found: ApiDiagnostic): ts.DiagnosticMessageChain => ({
  messageText: found.text,
  category: found.category,
  code: found.code,
  next: (found.messageChain ?? []).map(chain),
})

/**
 * A diagnostic of TypeScript 7's API in TypeScript 6's shape, so it is moved back and printed the
 * same way. `file` gives the source file of a file it read, or nothing for one it did not.
 */
export function toDiagnostic(
  found: ApiDiagnostic,
  file: (fileName: string) => ts.SourceFile | undefined,
): ts.Diagnostic {
  const located = (diagnostic: ApiDiagnostic) => {
    const source = diagnostic.fileName === undefined ? undefined : file(diagnostic.fileName)
    return {
      file: source,
      start: source && diagnostic.pos,
      length: source && diagnostic.end - diagnostic.pos,
      category: diagnostic.category,
      code: diagnostic.code,
      messageText: messageText(diagnostic),
    }
  }
  const related = found.relatedInformation?.map(located)
  return related ? { ...located(found), relatedInformation: related } : located(found)
}

// A file's text, or nothing for a file that is not there, which TypeScript reports as tsc does.
function readText(fileName: string) {
  try {
    return readFileSync(fileName, "utf8")
  } catch {
    return undefined
  }
}

const sourceFile = (fileName: string, text: string) =>
  ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, false)

const formatHost: ts.FormatDiagnosticsHost = {
  getCurrentDirectory: ts.sys.getCurrentDirectory,
  getCanonicalFileName: (fileName) => fileName,
  getNewLine: () => ts.sys.newLine,
}

/**
 * TypeScript 7, which checks a project in a process of its own through its API. It reads each of
 * the project's files through the checker, which gives it the translation.
 */
export const typescript7 = (typescript: TypeScript7, version: string) =>
  Layer.succeed(Engine, {
    version,
    check: Effect.fn("check.typescript7")(function* (project: string) {
      const path = resolve(project)
      // The project's options, once its config is read. TypeScript reads no file of the project
      // before that.
      let options: ts.CompilerOptions = {}
      const translations = new Translations(() => options)
      const readFile = (fileName: string) => {
        const text = isProjectSource(fileName) ? readText(fileName) : undefined
        return text === undefined ? undefined : translations.read(fileName, text)
      }
      const client = yield* Effect.acquireRelease(
        Effect.sync(() => new typescript.API({ cwd: dirname(path), fs: { readFile } })),
        (client) => Effect.sync(() => client.close()),
      )
      const config = yield* Effect.try({
        try: () => client.parseConfigFile(path),
        catch: () => new ConfigException({ path: project, message: `Cannot read file '${path}'.` }),
      })
      const { jsxImportSource } = config.options
      options = typeof jsxImportSource === "string" ? { jsxImportSource } : {}
      const opened = client.updateSnapshot({ openProjects: [path] }).getProject(path)
      const { program } = yield* Effect.fromNullishOr(opened).pipe(Effect.orDie)
      const invalid = program.getConfigFileParsingDiagnostics()
      if (invalid.length > 0) {
        const text = readFileSync(path, "utf8")
        const errors = invalid.map((found) => toDiagnostic(found, () => sourceFile(path, text)))
        return yield* new ConfigException({
          path: project,
          message: ts.formatDiagnostics(errors, formatHost).trim(),
        })
      }
      // A solution-style config only references other projects, which tsc builds one by one.
      if (config.fileNames.length === 0) {
        return yield* new ConfigException({
          path: project,
          message: `${project} has no files of its own. Check each project it references instead.`,
        })
      }
      // The source file of each file TypeScript read, as it read it.
      const files = new Map<string, ts.SourceFile | undefined>()
      const file = (fileName: string) => {
        if (!files.has(fileName)) {
          const read = Option.fromNullishOr(program.getSourceFile(fileName))
          files.set(
            fileName,
            Option.getOrUndefined(Option.map(read, ({ text }) => sourceFile(fileName, text))),
          )
        }
        return files.get(fileName)
      }
      const found = [
        ...program.getProgramDiagnostics(),
        ...program.getSyntacticDiagnostics(),
        ...program.getGlobalDiagnostics(),
        ...program.getSemanticDiagnostics(),
      ]
      yield* Effect.annotateCurrentSpan({
        files: config.fileNames.length,
        views: translations.translated.size,
      })
      const diagnostics = ts.sortAndDeduplicateDiagnostics(
        found.map((diagnostic) => toDiagnostic(diagnostic, file)),
      )
      return { diagnostics, translated: translations.translated }
    }, Effect.scoped),
  })
