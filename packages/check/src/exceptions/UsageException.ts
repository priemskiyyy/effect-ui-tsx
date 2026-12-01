import { Data } from "effect"

/** A command line the checker does not understand. */
export class UsageException extends Data.TaggedError("UsageException")<{
  message: string
}> {}
