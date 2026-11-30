import type { DiagnosticCode } from "src/source/diagnostics"
import { Data } from "effect"
import type { SourceLocation } from "src/exceptions/SourceSyntaxException"

/** An authored file that the compiler could not read as part of a feature. */
export class InvalidSourceException extends Data.TaggedError("InvalidSourceException")<{
  path: string
  message: string
  code: DiagnosticCode
  location: SourceLocation
}> {}
