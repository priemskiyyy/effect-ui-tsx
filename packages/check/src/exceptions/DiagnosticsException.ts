import { Data } from "effect"

/** A project the checker found errors in. They are reported as diagnostics. */
export class DiagnosticsException extends Data.TaggedError("DiagnosticsException")<{
  errors: number
}> {}
