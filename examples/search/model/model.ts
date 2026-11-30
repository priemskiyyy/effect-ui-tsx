import { Schema } from "effect"
import { model } from "effect-ui-tsx"

const request = Schema.Union([
  Schema.TaggedStruct("Idle", {}),
  Schema.TaggedStruct("Loading", {}),
  Schema.TaggedStruct("Ready", { results: Schema.Array(Schema.String) }),
  Schema.TaggedStruct("Failed", { reason: Schema.String }),
])
export const searchModel = model(
  { query: "", request: { _tag: "Idle" } },
  { query: Schema.String, request },
)
