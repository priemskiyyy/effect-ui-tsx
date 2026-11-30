import { Schema } from "effect"
import { model } from "effect-ui-tsx"
import { AppRoute } from "../../routes"

export const shellModel = model(
  { route: AppRoute.Board(), dark: false, notice: "" },
  { route: AppRoute, dark: Schema.Boolean, notice: Schema.String },
)
