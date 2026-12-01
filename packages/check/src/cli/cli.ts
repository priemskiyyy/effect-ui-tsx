#!/usr/bin/env node
import { NodeFileSystem, NodeRuntime } from "@effect/platform-node"
import { Console, Effect, Stream } from "effect"
import { parseArguments } from "src/cli/arguments"
import { DiagnosticsException } from "src/exceptions/DiagnosticsException"
import { engineFor } from "src/engine/select"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"
import { checkProjectEffect } from "src/program/check"
import { formatDiagnostics, formatWatched, isError } from "src/report/format"
import { watchProject } from "src/watch/watch"

// Checks the project and prints what it found, as tsc does. Errors fail the run.
const program = Effect.gen(function* () {
  const { project, pretty, typescript, watch } = yield* parseArguments(
    process.argv.slice(2),
    !!process.stdout.isTTY,
  )
  const engine = engineFor(project, typescript)
  const options = { pretty, currentDirectory: process.cwd() }
  if (watch) {
    // Runs until it is stopped. In a terminal, each check starts on a clear screen, as with tsc.
    return yield* watchProject(project).pipe(
      Stream.runForEach((event) =>
        Effect.gen(function* () {
          if (pretty && event._tag === "Started") {
            yield* Console.clear
          }
          yield* Console.log(formatWatched(event, options, new Date().toLocaleTimeString()))
        }),
      ),
      Effect.provide([engine, NodeFileSystem.layer]),
    )
  }
  const { diagnostics } = yield* checkProjectEffect(project).pipe(Effect.provide(engine))
  if (diagnostics.length > 0) {
    yield* Console.log(formatDiagnostics(diagnostics, options))
  }
  const errors = diagnostics.filter(isError).length
  if (errors > 0) {
    return yield* new DiagnosticsException({ errors })
  }
})

NodeRuntime.runMain(
  program.pipe(
    Effect.tapError((error) => {
      if (error._tag === "DiagnosticsException") {
        // Already printed, with tsc's summary.
        return Effect.void
      }
      if (
        error._tag === "ConfigException" ||
        error._tag === "EngineException" ||
        error._tag === "UsageException" ||
        error._tag === "WatchException"
      ) {
        return Console.error(error.message)
      }
      /* c8 ignore next 2 */
      return assertUnreachable(error)
    }),
  ),
  { disableErrorReporting: true },
)
