import { Command } from "@effect/ui"
import { Schema } from "effect"
import { SearchCatalog } from "../catalog"
import { controller } from "../module"

export const searchController = controller().actions(({ on }) => ({
  search: on({ query: Schema.String }, (_, { query }) => ({
    query,
    request: { _tag: "Loading" },
  })).run((_, { query }) =>
    SearchCatalog.make({ query }).pipe(
      Command.match({
        onSuccess: (results) => ({ _tag: "found" as const, results }),
        onFailure: ({ reason }) => ({ _tag: "failed" as const, reason }),
      }),
    ),
  ),
  cancel: on({}, () => ({ query: "", request: { _tag: "Idle" } })).run(() =>
    Command.interrupt(SearchCatalog),
  ),
  found: on({ results: Schema.Array(Schema.String) }, (state, { results }) => ({
    ...state,
    request: { _tag: "Ready", results },
  })),
  failed: on({ reason: Schema.String }, (state, { reason }) => ({
    ...state,
    request: { _tag: "Failed", reason },
  })),
}))
