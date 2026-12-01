import { Context, type Effect } from "effect"
import type ts from "typescript"
import type { ConfigException } from "src/exceptions/ConfigException"
import type { EngineException } from "src/exceptions/EngineException"
import type { Translated } from "src/program/translations"

/** What a TypeScript found in a project, read the way the checker reads it. */
export interface Found {
  /** Each diagnostic, on what TypeScript read: a translated file's are on its translation. */
  readonly diagnostics: ReadonlyArray<ts.Diagnostic>
  /** Each file TypeScript read translated, by its name. */
  readonly translated: ReadonlyMap<string, Translated>
}

/** The TypeScript that checks a project, with each of its files read as the checker translates it. */
export class Engine extends Context.Service<
  Engine,
  {
    /** The version of TypeScript it runs. */
    readonly version: string
    /**
     * Checks the project of a tsconfig.json. A project that cannot be read fails with a
     * `ConfigException`, and a TypeScript that fails while it checks with an `EngineException`.
     */
    readonly check: (project: string) => Effect.Effect<Found, ConfigException | EngineException>
  }
>()("effect-ui-tsx-check/Engine") {}
