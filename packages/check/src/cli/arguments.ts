import { Effect } from "effect"
import { UsageException } from "src/exceptions/UsageException"

/** What the command line asks for. */
export interface Arguments {
  readonly project: string
  readonly pretty: boolean
}

export const usage =
  "Usage: effect-ui-tsx-check [--project <tsconfig.json>] [--pretty | --no-pretty]"

/**
 * Reads the command line. The project defaults to tsconfig.json in the current directory, and the
 * output is pretty when it goes to a terminal, as with tsc.
 */
export const parseArguments = Effect.fn("cli.parseArguments")(function* (
  args: ReadonlyArray<string>,
  terminal: boolean,
) {
  let project = "tsconfig.json"
  let pretty = terminal
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]
    if (arg === "--project" || arg === "-p") {
      const value = args[++index]
      if (value === undefined) {
        return yield* new UsageException({ message: `${arg} needs a path.\n${usage}` })
      }
      project = value
    } else if (arg === "--pretty") {
      pretty = true
    } else if (arg === "--no-pretty") {
      pretty = false
    } else {
      return yield* new UsageException({ message: `Unknown argument: ${arg}\n${usage}` })
    }
  }
  return { project, pretty } satisfies Arguments
})
