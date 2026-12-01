#!/usr/bin/env node
import { NodeRuntime } from "@effect/platform-node"
import { Console, Effect } from "effect"
import { parseArguments } from "src/cli/arguments"
import { DiagnosticsException } from "src/exceptions/DiagnosticsException"
import { checkProjectEffect } from "src/program/check"
import { formatDiagnostics, isError } from "src/report/format"

// Checks the project and prints what it found, as tsc does. Errors fail the run.
const program = Effect.gen(function* () {
  const { project, pretty } = yield* parseArguments(process.argv.slice(2), !!process.stdout.isTTY)
  const { diagnostics } = yield* checkProjectEffect(project)
  if (diagnostics.length > 0) {
    yield* Console.log(formatDiagnostics(diagnostics, { pretty, currentDirectory: process.cwd() }))
  }
  const errors = diagnostics.filter(isError).length
  if (errors > 0) {
    return yield* new DiagnosticsException({ errors })
  }
})

NodeRuntime.runMain(
  program.pipe(
    Effect.tapError((error) => {
      switch (error._tag) {
        case "DiagnosticsException":
          // Already printed, with tsc's summary.
          return Effect.void
        case "ConfigException":
        case "UsageException":
          return Console.error(error.message)
      }
    }),
  ),
  { disableErrorReporting: true },
)
