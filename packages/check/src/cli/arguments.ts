import { Effect } from "effect"
import { UsageException } from "src/exceptions/UsageException"

/** What the command line asks for. */
export interface Arguments {
  readonly project: string
  readonly pretty: boolean
  /** The TypeScript package to check with, when one is named. */
  readonly typescript: string | undefined
  /** Whether to check again each time a file changes, until stopped. */
  readonly watch: boolean
}

export const usage =
  "Usage: effect-ui-tsx-check [--project <tsconfig.json>] [--typescript <package>] [--watch] [--pretty | --no-pretty]"

/**
 * Reads the command line. The project defaults to tsconfig.json in the current directory, and the
 * output is pretty when it goes to a terminal, as with tsc. `--typescript` names the TypeScript
 * package to check with, found from the project, and `--watch` checks again on each change.
 */
export const parseArguments = Effect.fn("cli.parseArguments")(function* (
  args: ReadonlyArray<string>,
  terminal: boolean,
) {
  let project = "tsconfig.json"
  let pretty = terminal
  let typescript: string | undefined
  let watch = false
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]
    if (arg === "--project" || arg === "-p" || arg === "--typescript") {
      const value = args[++index]
      if (value === undefined) {
        return yield* new UsageException({ message: `${arg} needs a value.\n${usage}` })
      }
      if (arg === "--typescript") {
        typescript = value
        continue
      }
      project = value
      continue
    }
    if (arg === "--watch" || arg === "-w") {
      watch = true
      continue
    }
    if (arg === "--pretty" || arg === "--no-pretty") {
      pretty = arg === "--pretty"
      continue
    }
    return yield* new UsageException({ message: `Unknown argument: ${arg}\n${usage}` })
  }
  return { project, pretty, typescript, watch } satisfies Arguments
})
