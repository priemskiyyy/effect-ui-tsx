import { Data } from "effect"

/** A project configuration that TypeScript could not read, such as a missing or invalid tsconfig. */
export class ConfigException extends Data.TaggedError("ConfigException")<{
  path: string
  message: string
}> {}
