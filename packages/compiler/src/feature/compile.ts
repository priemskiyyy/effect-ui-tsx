import { Effect, FileSystem } from "effect"
import { resolve } from "node:path"
import type ts from "typescript"
import type { PlatformError } from "effect/PlatformError"
import { InvalidLayoutException } from "src/exceptions/InvalidLayoutException"
import type { InvalidSourceException } from "src/exceptions/InvalidSourceException"
import type { OutputConflictException } from "src/exceptions/OutputConflictException"
import { featureEntries, importPath } from "src/feature/entries"
import { featureLayout } from "src/feature/layout"
import { renderBindings, renderModule } from "src/feature/render"
import { withFeatureLock } from "src/output/lock"
import { writeOutputs } from "src/output/publish"
import { controllerInfo } from "src/source/controller"
import { modelExport } from "src/source/model"
import { moduleDeclaration } from "src/source/module"
import { inspectSource } from "src/source/inspect"
import { parseFile } from "src/source/syntax"
import { requireViewExport } from "src/source/view"

/** Every way compiling a feature can fail. */
export type CompileError =
  | InvalidSourceException
  | InvalidLayoutException
  | OutputConflictException
  | PlatformError

/** What compiling a feature produced, and which files it was read from. */
export interface Compilation {
  name: string
  outputs: string[]
  viewPath: string
}

// Reads one authored file. A syntax error in it fails with the file and position.
const readSource = Effect.fn("compiler.readSource")(function* <A>(
  path: string,
  inspect: (source: ts.SourceFile) => A,
) {
  const fs = yield* FileSystem.FileSystem
  const text = yield* fs.readFileString(path)
  return yield* inspectSource(path, () => inspect(parseFile(path, text)))
})

const compile = Effect.fn("compiler.compileFeature")(function* (root: string) {
  const fs = yield* FileSystem.FileSystem
  const layout = featureLayout(root)
  const declaration = yield* readSource(layout.declaration, moduleDeclaration)
  const { name } = declaration
  yield* Effect.annotateCurrentSpan({ feature: name, root })
  const model = yield* readSource(layout.model, modelExport)
  const entries = yield* featureEntries(root, declaration)
  const viewSource = yield* fs.readFileString(entries.view.file).pipe(
    Effect.catchReason("PlatformError", "NotFound", () =>
      Effect.fail(
        new InvalidLayoutException({
          path: entries.view.file,
          message: `Missing view: ${entries.view.file}`,
        }),
      ),
    ),
  )
  yield* inspectSource(entries.view.file, () =>
    requireViewExport(parseFile(entries.view.file, viewSource), entries.view.name),
  )
  const controller = yield* readSource(entries.controller.file, (source) =>
    controllerInfo(source, entries.publicPath, entries.bindingPath),
  )
  if (entries.controller.name && entries.controller.name !== controller.name) {
    return yield* new InvalidLayoutException({
      path: entries.controller.file,
      message: `Expected ${entries.controller.file} to export controller ${entries.controller.name}`,
    })
  }
  const companion = importPath(root, entries.companion)
  const generated = renderModule({
    name,
    controller: controller.name,
    factoryPath: importPath(root, entries.factory).slice(0, -3),
    controllerPath: companion.slice(0, -3),
    viewName: entries.view.name,
    viewPath: importPath(root, entries.view.file).slice(0, -4),
  })
  const outputs = [
    { path: entries.factory, content: renderBindings(model) },
    { path: entries.companion, content: controller.implementation },
    {
      path: layout.module,
      content: "// Controller companion: " + JSON.stringify(companion) + "\n" + generated,
    },
  ]
  if (new Set(outputs.map((output) => output.path)).size !== outputs.length) {
    return yield* new InvalidLayoutException({
      path: entries.controller.file,
      message: `Controller companion collides with a generated module: ${entries.controller.file}`,
    })
  }
  yield* writeOutputs(root, outputs)
  return {
    name,
    outputs: outputs.map((file) => file.path),
    viewPath: entries.view.file,
  } satisfies Compilation
})

/** Compiles one feature directory. It holds the feature's lock for the duration. */
export function compileFeatureEffect(
  directory: string,
): Effect.Effect<Compilation, CompileError, FileSystem.FileSystem> {
  const root = resolve(directory)
  return withFeatureLock(root, compile(root))
}
