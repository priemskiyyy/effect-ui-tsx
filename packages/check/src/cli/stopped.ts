import { Cause } from "effect"
import type { ConfigException } from "src/exceptions/ConfigException"
import type { DiagnosticsException } from "src/exceptions/DiagnosticsException"
import type { EngineException } from "src/exceptions/EngineException"
import type { UsageException } from "src/exceptions/UsageException"
import type { WatchException } from "src/exceptions/WatchException"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"

/** Every way the CLI can fail, rather than finish. */
export type Stop =
  | ConfigException
  | DiagnosticsException
  | EngineException
  | UsageException
  | WatchException

const issues = "https://github.com/priemskiyyy/effect-ui-tsx/issues"

/**
 * What the CLI prints when it stops before it finishes: why, for a failure it knows, and for an
 * error it did not expect, all that is known of it and where to report it. Nothing when it found
 * errors, which it has printed already, or when it was interrupted.
 */
export function stopped(cause: Cause.Cause<Stop>): string | undefined {
  const failure = cause.reasons.find(Cause.isFailReason)
  if (failure !== undefined) {
    return explain(failure.error)
  }
  if (cause.reasons.some(Cause.isDieReason)) {
    return (
      `effect-ui-tsx-check stopped on an error it did not expect. Please report it at ${issues}, ` +
      `with what follows:\n\n${Cause.pretty(cause)}`
    )
  }
  return undefined
}

function explain(error: Stop): string | undefined {
  if (error._tag === "DiagnosticsException") {
    // Already printed, with tsc's summary.
    return undefined
  }
  if (
    error._tag === "ConfigException" ||
    error._tag === "EngineException" ||
    error._tag === "UsageException" ||
    error._tag === "WatchException"
  ) {
    return error.message
  }
  /* c8 ignore next 2 */
  return assertUnreachable(error)
}
