import { Head, type Component } from "@effect/ui"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx"
import { GetFact } from "../../examples/facts/GetFact"
import type { Facts } from "../../examples/facts/module"
import { GetUser, ListMessages } from "../fixtures/queries"

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

// A query's args come from the state and props, and its result reaches the head, the
// subscriptions and the view.
const facts = controller(model({ fruit: "Apple" }))
  .props({ prefix: Schema.String })
  .queries({
    fact: {
      query: GetFact,
      args: ({ state, props }) => (state.fruit ? { name: props.prefix + state.fruit } : undefined),
      debounce: "200 millis",
    },
  })
  .head(({ state, queries }) => [
    Head.title(AsyncResult.isSuccess(queries.fact) ? queries.fact.value : state.fruit),
  ])
  .actions(({ set }) => ({ choose: set("fruit") }))
  .subscriptions(({ queries }) => [AsyncResult.isSuccess(queries.fact) && null])
// A list with nothing switched on requires nothing.

const FactsView: View<typeof facts> = ({ queries }) => (
  <p>
    {AsyncResult.match(queries.fact, {
      onInitial: () => "Loading",
      onFailure: () => "Unknown",
      onSuccess: ({ value }) => value.toUpperCase(),
    })}
    {/* @ts-expect-error The controller declares no such query. */}
    {queries.missing}
  </p>
)
const Typed = component({ name: "Typed", controller: facts, view: FactsView })

// A result is typed by its query: here a string, or the query's own error.
type FactResult = ViewProps<typeof facts>["queries"]["fact"]
export type ResultIsTyped = Assert<Equal<AsyncResult.AsyncResult.Success<FactResult>, string>>

// The query service becomes a requirement of the component.
export type RequiresTheQuery = Assert<Equal<Component.Requirements<typeof Typed>, GetFact>>
export type ExampleRequiresTheQuery = Assert<Equal<Component.Requirements<typeof Facts>, GetFact>>

controller(model({ fruit: "" })).queries({
  // @ts-expect-error The query is read by name.
  fact: { query: GetFact, args: () => ({ id: 1 }) },
})
controller(model({ fruit: "" }))
  // @ts-expect-error The head reads the queries the controller declared before it.
  .head(({ queries }) => [Head.title(String(queries.fact))])

// Keyed and infinite queries.
const lists = controller(model({ ids: ["a"] }, { ids: Schema.Array(Schema.String) }))
  .queries({ feed: { query: ListMessages, args: () => ({ room: "main" }) } })
  .queries({ fact: { query: GetFact, args: () => ({ name: "Apple" }) } })
  .keyedQueries({ users: { query: GetUser, args: ({ state }) => state.ids.map((id) => ({ id })) } })
  .actions(({ on }) => ({
    more: on({}, (state) => state).loadMore("feed"),
    // @ts-expect-error Only a list that loads pages can load more.
    wrong: on({}, (state) => state).loadMore("fact"),
    // @ts-expect-error The controller declares no such query.
    missing: on({}, (state) => state).reload("nothing"),
    read: on({}, (state, _message, _props, queries) => ({
      ids: queries.users.map(({ args }) => args.id),
    })),
  }))
type Lists = ViewProps<typeof lists>["queries"]
// A keyed query is a list of entries, and an infinite one succeeds with its items.
export type UsersAreEntries = Assert<Equal<Lists["users"][number]["args"], { readonly id: string }>>
export type FeedHasItems = Assert<
  AsyncResult.AsyncResult.Success<Lists["feed"]> extends {
    readonly items: ReadonlyArray<{ readonly id: string; readonly text: string }>
  }
    ? true
    : false
>
controller(model({ ids: ["a"] }, { ids: Schema.Array(Schema.String) })).keyedQueries({
  // @ts-expect-error A keyed query returns a list of args.
  users: { query: GetUser, args: () => ({ id: "a" }) },
})
