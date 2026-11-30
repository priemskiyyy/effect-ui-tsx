import { Command } from "@effect/ui"
import { Effect, Schema } from "effect"

export class SearchUnavailable extends Schema.TaggedError<SearchUnavailable>()(
  "SearchUnavailable",
  { reason: Schema.String },
) {}

export class SearchCatalog extends Command.Service<SearchCatalog>()("search/SearchCatalog", {
  args: { query: Schema.String },
  mode: "switch",
  success: Schema.Array(Schema.String),
  error: SearchUnavailable,
}) {
  static http(endpoint: URL) {
    return this.toLayer(({ query }) =>
      Effect.gen(function* () {
        const url = new URL(endpoint)
        url.searchParams.set("q", query)
        const results = yield* Effect.tryPromise({
          try: async (signal): Promise<unknown> => {
            const response = await fetch(url, { signal })
            if (!response.ok) {
              throw new SearchUnavailable({ reason: "The catalog is unavailable." })
            }
            return response.json()
          },
          catch: (cause) =>
            cause instanceof SearchUnavailable
              ? cause
              : new SearchUnavailable({ reason: "Could not read the catalog." }),
        })
        return yield* Schema.decodeUnknownEffect(Schema.Array(Schema.String))(results).pipe(
          Effect.mapError(() => new SearchUnavailable({ reason: "Invalid search results." })),
        )
      }),
    )
  }
}
