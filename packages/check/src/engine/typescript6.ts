import { Effect, Layer } from "effect"
import ts from "typescript"
import { Engine } from "src/engine/Engine"
import { readConfig } from "src/program/config"
import { checkedHost } from "src/program/host"
import { Translations } from "src/program/translations"

/** The checker's own TypeScript 6, which checks a project in this process, as `tsc -p` does. */
export const typescript6 = Layer.succeed(Engine, {
  version: ts.version,
  check: Effect.fn("check.typescript6")(function* (project: string) {
    const config = yield* readConfig(project)
    const translations = new Translations(() => config.options)
    const host = checkedHost(config.options, translations)
    // A referenced project is read from its sources, as part of this program.
    const program = ts.createProgram({ rootNames: config.fileNames, options: config.options, host })
    const diagnostics = ts.getPreEmitDiagnostics(program)
    yield* Effect.annotateCurrentSpan({
      files: config.fileNames.length,
      views: translations.translated.size,
    })
    return { diagnostics, translated: translations.translated }
  }),
})
