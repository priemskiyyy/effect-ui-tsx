import { Command } from "@effect/ui"
import { Effect, Schema } from "effect"
import { makeAppearance } from "./host/nitro.ts"

/**
 * Shows the app light or dark. The view's colors follow the app's state; this makes UIKit's own
 * colors follow too: the status bar, and the text an input draws.
 */
export class ApplyScheme extends Command.Service<ApplyScheme>()("nitro-example/ApplyScheme", {
  args: { dark: Schema.Boolean },
}) {
  /** NitroUI's appearance, set for the whole app. */
  static readonly nitro = this.toLayer(({ dark }) =>
    Effect.sync(() => makeAppearance().setColorScheme(dark ? "dark" : "light")),
  )
}

/** Whether the system shows dark now, for the app's first frame. */
export const systemIsDark = (): boolean => makeAppearance().getColorScheme() === "dark"
