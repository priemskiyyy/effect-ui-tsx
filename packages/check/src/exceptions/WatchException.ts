import { Data } from "effect"

/** A project whose files cannot be watched, such as one whose directory does not exist. */
export class WatchException extends Data.TaggedError("WatchException")<{
  project: string
  message: string
}> {}
