import { MessageLog } from "@effect/ui"

// Effect UI records every update of every mounted component to the message log it is given.
// This one keeps the last entries in memory. `MessageLog.socket` streams them to devtools instead.
export const memory = MessageLog.makeMemory({ size: 200 })

const tagOf = (message: unknown) => (message as { readonly _tag: string })._tag

/** The latest updates of every feature but the log itself, newest first. */
export const recent = (count: number) =>
  memory
    .entries()
    .flatMap((entry) =>
      entry._tag === "Update" && !entry.path.includes("/Log")
        ? [`${entry.path} · ${tagOf(entry.message)}`]
        : [],
    )
    .slice(-count)
    .reverse()
