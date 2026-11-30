import type { Command, Component } from "@effect/ui"
import { controller, model } from "effect-ui-tsx"
import type { Search } from "../../examples/search/module"
import type { SearchCatalog } from "../../examples/search/catalog"

type NeedsCatalog = Component.Requirements<typeof Search>
type Assert<T extends true> = T
export type RetainsCommandService = Assert<[SearchCatalog] extends [NeedsCatalog] ? true : false>
export type RequiresOnlyCatalog = Assert<[NeedsCatalog] extends [SearchCatalog] ? true : false>

const state = model({ value: "" })
declare const found: Command.Command<{ _tag: "found"; value: string }>
declare const wrong: Command.Command<{ _tag: "missing" }>
declare const wrongPayload: Command.Command<{ _tag: "found"; value: number }>
controller(state).actions(({ on, set }) => ({
  found: set("value"),
  load: on({}, (current) => current).run(() => found),
}))
controller(state).actions(({ on, set }) => ({
  found: set("value"),
  // @ts-expect-error Command results must name a message handled by this controller.
  load: on({}, (current) => current).run(() => wrong),
}))
controller(state).actions(({ on, set }) => ({
  found: set("value"),
  // @ts-expect-error Command results must carry the message's declared payload.
  load: on({}, (current) => current).run(() => wrongPayload),
}))
