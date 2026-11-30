import { Effect } from "effect"
import { InvalidSourceException } from "src/exceptions/InvalidSourceException"
import { SourceSyntaxException } from "src/exceptions/SourceSyntaxException"

/** Runs a synchronous reader of an authored file. Its syntax errors become typed failures. */
export function inspectSource<A>(path: string, inspect: () => A) {
  return Effect.try({
    try: inspect,
    catch(cause) {
      if (cause instanceof SourceSyntaxException) {
        return new InvalidSourceException({
          path,
          message: cause.message,
          code: cause.code,
          location: cause.location,
        })
      }
      // Anything else is a defect in the compiler, not in the feature.
      throw cause
    },
  })
}
