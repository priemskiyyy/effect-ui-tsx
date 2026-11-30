import type { Component, Query } from "@effect/ui"
import type { Duration } from "effect"
import type { Fields, State } from "src/model/model"

// What a query's args are read from: the state, the props, and the results of the queries
// declared in earlier steps.
type Reads<F extends Fields, PR extends Fields, Before> = {
  state: State<F>
  props: State<PR>
  queries: QueryResults<Before>
}

/** Query services by the name a feature gives each one. */
export type Queries = Record<string, Query.Query.Any>

/** How a feature declares queries it reads once each. */
export type QueryDeclarations<F extends Fields, PR extends Fields, Q, Before = {}> = {
  readonly [Name in keyof Q]: {
    /** A query service made with `Query.Service`, or a list made with `Query.InfiniteService`. */
    readonly query: Q[Name]
    /** The args to read the query with. Return undefined to leave the query off. */
    readonly args: (current: Reads<F, PR, Before>) => Query.Query.Args<Q[Name]> | undefined
    /** Waits for the args to stay the same this long before fetching. */
    readonly debounce?: Duration.Input
    /** Shows no result while new args load, instead of the previous one. */
    readonly dropPrevious?: true
  }
}

/** How a feature declares queries it reads once for each of several args. */
export type KeyedDeclarations<F extends Fields, PR extends Fields, Q, Before = {}> = {
  readonly [Name in keyof Q]: {
    readonly query: Q[Name]
    /** The args to read the query with, one entry of the result for each. */
    readonly args: (current: Reads<F, PR, Before>) => ReadonlyArray<Query.Query.Args<Q[Name]>>
  }
}

/** Queries read once each, as Effect UI lists them on a component. */
export type Single<Q> = {
  readonly [Name in keyof Q]: Q[Name] extends Query.Query.Any ? Component.QueryOne<Q[Name]> : never
}
/** Queries read once per args, as Effect UI lists them on a component. */
export type Keyed<Q> = {
  readonly [Name in keyof Q]: Q[Name] extends Query.Query.Any ? Component.QueryMany<Q[Name]> : never
}

/**
 * The latest result of each query. A query is an `AsyncResult`: initial, a success or a failure.
 * A keyed query is a list of entries, each with its args and its own result. An infinite query
 * succeeds with its `items`, its `pages` and whether there are `more`.
 */
export type QueryResults<Q> = { readonly [Name in keyof Q]: Component.QueryResultOf<Q[Name]> }
