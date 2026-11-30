import { Data } from "effect"

/** An output the compiler may not write: a file it does not own, or a feature another run holds. */
export class OutputConflictException extends Data.TaggedError("OutputConflictException")<{
  path: string
  message: string
}> {}
