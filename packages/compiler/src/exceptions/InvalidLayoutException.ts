import { Data } from "effect"

/** A feature whose files are not where its declaration says they are. */
export class InvalidLayoutException extends Data.TaggedError("InvalidLayoutException")<{
  path: string
  message: string
}> {}
