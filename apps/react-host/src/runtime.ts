import { DevTools } from "@effect/ui-devtools"
import { Layer, ManagedRuntime } from "effect"

// Every island runs in this one runtime, so they share what it provides. In development that is
// Effect UI's devtools: one panel for the whole page, listing each island's actions and state.
export const islands = ManagedRuntime.make(
  import.meta.env.DEV ? DevTools.layer({ position: "BottomRight" }) : Layer.empty,
)
