#!/usr/bin/env node
import { NodeFileSystem, NodeRuntime } from "@effect/platform-node"
import { Cause, Console, Effect, Ref, Schedule } from "effect"
import { resolve } from "node:path"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"
import { compileFeatureEffect } from "src/feature/compile"
import { featureWatcher, type FeatureRevision } from "src/watch/watcher"

// Reports each new revision of a feature once, and looks again shortly after.
const watch = Effect.fn("cli.watch")(function* (directory: string) {
  const refresh = featureWatcher(resolve(directory))
  const reported = yield* Ref.make<FeatureRevision | undefined>(undefined)
  const report = Effect.gen(function* () {
    const revision = yield* refresh
    if (revision === (yield* Ref.getAndSet(reported, revision))) {
      return
    }
    if (revision._tag === "Failed") {
      return yield* Console.error(revision.error.message)
    }
    if (revision._tag === "Ready") {
      return yield* Console.log(`Generated ${revision.compilation.name}`)
    }
    /* c8 ignore next 2 */
    return assertUnreachable(revision)
  })
  return yield* Effect.repeat(report, Schedule.spaced("200 millis"))
})

const args = process.argv.slice(2)
const watching = args[0] === "--watch"
const directories = watching ? args.slice(1) : args
const program =
  directories.length === 0
    ? Effect.fail(new Error("Usage: effect-ui-tsx [--watch] <feature-directory> [...]"))
    : watching
      ? Effect.forEach(directories, watch, { discard: true, concurrency: "unbounded" })
      : Effect.forEach(directories, compileFeatureEffect, { discard: true })

NodeRuntime.runMain(
  program.pipe(
    Effect.provide(NodeFileSystem.layer),
    Effect.tapCause((cause) => Console.error(Cause.pretty(cause))),
  ),
  { disableErrorReporting: true },
)
