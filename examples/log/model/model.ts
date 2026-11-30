import { Schema } from "effect"
import { model } from "effect-ui-tsx"

export const logModel = model({ lines: [] }, { lines: Schema.Array(Schema.String) })
