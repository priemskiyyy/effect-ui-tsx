import { Effect, FileSystem, Match } from "effect"
import { dirname, join, relative, resolve, sep } from "node:path"
import { companionOf, featureLayout } from "src/feature/layout"
import { isAuthoredIn, isControllerFile } from "src/predicates/paths"
import type { Entry, Wiring } from "src/source/module"
import { InvalidLayoutException } from "src/exceptions/InvalidLayoutException"

export function importPath(from: string, to: string) {
  const path = relative(from, to).split(sep).join("/")
  // A folder such as .internal starts with a dot too, and still needs the prefix.
  return path.startsWith("./") || path.startsWith("../") ? path : "./" + path
}

export function factoryFile(root: string, companion: string) {
  const { bindings, alternateBindings } = featureLayout(root)
  return companion === bindings ? alternateBindings : bindings
}

function ownedSource(root: string, entry: Entry, extension: string) {
  const file = resolve(root, entry.path.endsWith(extension) ? entry.path : entry.path + extension)
  if (!isAuthoredIn(root)(file)) {
    return Effect.fail(
      new InvalidLayoutException({
        path: file,
        message: `Expected an authored file inside the feature: ${entry.path}`,
      }),
    )
  }
  return Effect.succeed({ file, name: entry.name })
}

const discoverController = Effect.fn("compiler.discoverController")(function* (root: string) {
  const fs = yield* FileSystem.FileSystem
  const directory = featureLayout(root).controllers
  const files = (yield* fs.readDirectory(directory)).filter(isControllerFile)
  if (files.length !== 1) {
    return yield* new InvalidLayoutException({
      path: directory,
      message: `${directory}: expected one *Controller.ts entry`,
    })
  }
  return { file: join(directory, files[0]), name: undefined }
})

function discoverView(root: string, name: string) {
  return { file: featureLayout(root).view(name), name: name + "View" }
}

export const featureEntries = Effect.fn("compiler.featureEntries")(function* (
  root: string,
  spec: Wiring,
) {
  const entries = yield* Match.value(spec).pipe(
    Match.tag("Discovered", ({ name }) =>
      Effect.map(discoverController(root), (controller) => ({
        controller,
        view: discoverView(root, name),
      })),
    ),
    Match.tag("Controller", ({ controller, name }) =>
      Effect.map(ownedSource(root, controller, ".ts"), (selected) => ({
        controller: selected,
        view: discoverView(root, name),
      })),
    ),
    Match.tag("ControllerAndView", ({ controller, view }) =>
      Effect.all({
        controller: ownedSource(root, controller, ".ts"),
        view: ownedSource(root, view, ".tsx"),
      }),
    ),
    Match.exhaustive,
  )
  const dir = dirname(entries.controller.file)
  const companion = companionOf(entries.controller.file)
  const factory = factoryFile(root, companion)
  return {
    ...entries,
    publicPath: importPath(dir, join(root, "module")),
    bindingPath: importPath(dir, factory.slice(0, -3)),
    factory,
    companion,
  }
})
