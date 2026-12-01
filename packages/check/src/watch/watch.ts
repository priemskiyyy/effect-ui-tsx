import { Effect, FileSystem, Result, Stream } from "effect"
import { dirname, resolve } from "node:path"
import type { Engine } from "src/engine/Engine"
import type { ConfigException } from "src/exceptions/ConfigException"
import type { EngineException } from "src/exceptions/EngineException"
import { WatchException } from "src/exceptions/WatchException"
import { isWatched } from "src/predicates/sources"
import { type CheckResult, checkProjectEffect } from "src/program/check"

/** What watching a project goes through: a check starts, first or after a change, and finishes. */
export type Watched =
  | { readonly _tag: "Started"; readonly change: boolean }
  | {
      readonly _tag: "Checked"
      /** What the check found, or why the project could not be read. The next change may fix it. */
      readonly outcome: Result.Result<CheckResult, ConfigException>
    }

/**
 * Checks a project, then again each time a file under its directory changes, as `tsc --watch`
 * does. Changes close together start one check, and a change while a check runs replaces it. A
 * project that cannot be read is reported, and watched until it can. The stream ends only when the
 * files cannot be watched, with a `WatchException`, or TypeScript fails, with an `EngineException`.
 */
export const watchProject = (
  project: string,
): Stream.Stream<Watched, EngineException | WatchException, Engine | FileSystem.FileSystem> =>
  Stream.unwrap(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const changes = fs.watch(dirname(resolve(project)), { recursive: true }).pipe(
        Stream.mapError(
          (error) =>
            new WatchException({
              project,
              message: `Cannot watch the files of ${project}: ${error.message}`,
            }),
        ),
        Stream.filter((event) => isWatched(event.path)),
        Stream.debounce("100 millis"),
        Stream.map(() => true),
      )
      return Stream.make(false).pipe(
        Stream.concat(changes),
        Stream.switchMap((change) =>
          Stream.succeed<Watched>({ _tag: "Started", change }).pipe(
            Stream.concat(
              Stream.fromEffect(
                checkProjectEffect(project).pipe(
                  Effect.map(Result.succeed),
                  Effect.catchTag("ConfigException", (error) => Effect.succeed(Result.fail(error))),
                  Effect.map((outcome): Watched => ({ _tag: "Checked", outcome })),
                ),
              ),
            ),
          ),
        ),
      )
    }),
  )
