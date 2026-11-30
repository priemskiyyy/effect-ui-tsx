import { Query } from "@effect/ui"
import { Effect, Schema, type Duration } from "effect"

export class UnknownFruit extends Schema.TaggedError<UnknownFruit>()("UnknownFruit", {
  name: Schema.String,
}) {}

const facts: Readonly<Record<string, string>> = {
  Apple: "Apple seeds need a cold winter before they sprout.",
  Banana: "A banana plant is a herb, and its trunk is made of leaves.",
  Cherry: "A cherry tree can carry several thousand cherries in a season.",
}

// A query caches one result per args. Choosing a fruit again shows its fact at once.
export class GetFact extends Query.Service<GetFact>()("examples/GetFact", {
  args: { name: Schema.String },
  success: Schema.String,
  error: UnknownFruit,
  staleTime: "1 minute",
}) {
  /** A fetcher that lives in memory and answers after a delay, standing in for a server. */
  static inMemory(delay: Duration.Input) {
    return this.toLayer(({ name }) => {
      const fact = facts[name]
      const answer =
        fact === undefined ? Effect.fail(new UnknownFruit({ name })) : Effect.succeed(fact)
      return Effect.delay(answer, delay)
    })
  }
}
