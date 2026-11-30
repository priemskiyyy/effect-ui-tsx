import { Schema } from "effect"
import { model } from "effect-ui-tsx"

export const filters = ["all", "open", "done"] as const

// The tasks themselves are a query result. The board owns only what the user is doing to them.
export const boardModel = model(
  { draft: "", filter: "all", problem: "" },
  { draft: Schema.String, filter: Schema.Literals(filters), problem: Schema.String },
)
