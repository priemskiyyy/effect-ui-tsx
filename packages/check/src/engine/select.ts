import { Effect, Layer } from "effect"
import { createRequire } from "node:module"
import { existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import type { Engine } from "src/engine/Engine"
import { typescript6 } from "src/engine/typescript6"
import { typescript7, type TypeScript7 } from "src/engine/typescript7"
import { EngineException } from "src/exceptions/EngineException"

// The manifest of a package as the project has it installed: in the node_modules of its directory or
// of one above. Global folders, such as those in NODE_PATH, are not the project's own.
function installed(directory: string, name: string): string | undefined {
  const manifest = join(directory, "node_modules", name, "package.json")
  if (existsSync(manifest)) {
    return manifest
  }
  const parent = dirname(directory)
  return parent === directory ? undefined : installed(parent, name)
}

/**
 * The TypeScript to check a project with. The package named, `typescript` unless another is, is
 * the one the project has installed. TypeScript 7 or later checks through its API, in a process of
 * its own. An older one, or a project that has none, is checked with the checker's TypeScript 6. A
 * package that is named and is not installed fails with an `EngineException`.
 */
export const engineFor = (
  project: string,
  typescript?: string,
): Layer.Layer<Engine, EngineException> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const name = typescript ?? "typescript"
      const directory = dirname(resolve(project))
      const manifest = installed(directory, name)
      if (manifest === undefined) {
        // A project without a TypeScript of its own is checked with the checker's.
        if (typescript === undefined) {
          return typescript6
        }
        return yield* new EngineException({
          typescript: name,
          message: `Cannot find ${name} from ${directory}.`,
        })
      }
      const { name: actual, version }: { readonly name: string; readonly version: string } =
        JSON.parse(readFileSync(manifest, "utf8"))
      if (Number(version.split(".")[0]) < 7) {
        return typescript6
      }
      // The package's own name reaches its API from inside it, under whatever name it is installed.
      const api = yield* Effect.tryPromise({
        try: (): Promise<TypeScript7> =>
          import(pathToFileURL(createRequire(manifest).resolve(`${actual}/unstable/sync`)).href),
        catch: () =>
          new EngineException({
            typescript: name,
            message: `${name} ${version} has no API the checker can use.`,
          }),
      })
      return typescript7(api, version, name)
    }),
  )
