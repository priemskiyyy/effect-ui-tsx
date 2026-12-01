import { Data } from "effect"

/** A TypeScript the checker was asked to run that it could not load, such as a missing package. */
export class EngineException extends Data.TaggedError("EngineException")<{
  typescript: string
  message: string
}> {}
