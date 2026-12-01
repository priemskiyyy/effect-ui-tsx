import { Effect } from "effect"
import ts from "typescript"
import { ConfigException } from "src/exceptions/ConfigException"

const host: ts.FormatDiagnosticsHost = {
  getCurrentDirectory: ts.sys.getCurrentDirectory,
  getCanonicalFileName: (fileName) => fileName,
  getNewLine: () => ts.sys.newLine,
}

/** Reads a project's tsconfig.json as `tsc -p` does. Its errors fail with a `ConfigException`. */
export const readConfig = Effect.fn("check.readConfig")(function* (path: string) {
  const unrecoverable: Array<ts.Diagnostic> = []
  const parsed = ts.getParsedCommandLineOfConfigFile(path, undefined, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => unrecoverable.push(diagnostic),
  })
  const errors = [...unrecoverable, ...(parsed?.errors ?? [])]
  if (!parsed || errors.length > 0) {
    return yield* new ConfigException({ path, message: ts.formatDiagnostics(errors, host).trim() })
  }
  // A solution-style config only references other projects, which tsc builds one by one.
  if (parsed.fileNames.length === 0) {
    return yield* new ConfigException({
      path,
      message: `${path} has no files of its own. Check each project it references instead.`,
    })
  }
  return parsed
})
