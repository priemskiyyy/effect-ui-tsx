import { Command } from "@effect/ui"
import { Schema } from "effect"

/**
 * Shows the app light or dark. The showcase only declares it: each engine's entry provides the
 * Layer that does it, so the same screens run on React Native's Fabric and on NitroUI.
 */
export class ApplyScheme extends Command.Service<ApplyScheme>()("showcase/ApplyScheme", {
  args: { scheme: Schema.Literals(["light", "dark"]) },
}) {}
