import type { Component } from "@effect/ui"
import type { QueryResults } from "src/controller/queries"
import type { Fields, Model, State } from "src/model/model"

/** A table of tagged payloads. A controller declares its events with one, like its messages. */
export type Cases = Record<string, Fields>
/** The tagged union an event table describes. */
export type EventOf<E extends Cases> = {
  [K in keyof E & string]: { readonly _tag: K } & State<E[K]>
}[keyof E & string]

// What a transition reads next to the state and the message. A feature without props takes none,
// so its transitions also run as update(state, message).
type Context<PR, QR> = keyof PR extends never
  ? [props?: PR, queries?: QR]
  : [props: PR, queries?: QR]

/** One message of a feature: its payload schema, its action's arguments and what follows it. */
export interface Operation<
  S,
  PR,
  E extends Cases,
  P extends Fields,
  Args extends ReadonlyArray<unknown>,
  C = never,
  Q = {},
> {
  payload: P
  args: (...args: Args) => State<P>
  update: (state: S, message: State<P>, ...context: Context<PR, QueryResults<Q>>) => S
  /** The commands run after the transition, in the order they were added. */
  commands: ReadonlyArray<(next: S, message: State<P>, props: PR, queries: QueryResults<Q>) => C>
  /** The events reported after the transition. A payload of undefined reports nothing. */
  emits: ReadonlyArray<{
    tag: keyof E & string
    payload: (next: S, message: State<P>, props: PR, queries: QueryResults<Q>) => unknown
  }>
  /** What the transition asks of the feature's infinite queries. */
  lists: ReadonlyArray<{ readonly issue: "loadMore" | "reset"; readonly query: string }>
  /** Whether commands and events are skipped when the transition returned the model unchanged. */
  whenChanged: boolean
  /** Runs a command after the transition. It must resolve to one of the controller's messages. */
  run<C2>(
    command: (next: S, message: State<P>, props: PR, queries: QueryResults<Q>) => C2,
  ): Operation<S, PR, E, P, Args, C | C2, Q>
  /** Reports an event to the parent after the transition. Return undefined to stay silent. */
  emit<K extends keyof E & string>(
    tag: K,
    payload: (
      next: S,
      message: State<P>,
      props: PR,
      queries: QueryResults<Q>,
    ) => State<E[K]> | undefined,
  ): Operation<S, PR, E, P, Args, C, Q>
  /** Loads the next page of one of the feature's infinite queries. */
  loadMore(query: Component.InfiniteNames<Q>): Operation<S, PR, E, P, Args, C, Q>
  /** Drops the pages of one of the feature's infinite queries and loads the first again. */
  reload(query: Component.InfiniteNames<Q>): Operation<S, PR, E, P, Args, C, Q>
}
export type AnyOperation = Operation<any, any, any, any, any, unknown, any>

type Field<F extends Fields> = Extract<keyof State<F> & keyof F, string>
type Payload<P extends Fields> = keyof P extends never ? [] : [payload: State<P>]

export interface Helpers<F extends Fields, PR extends Fields, E extends Cases, Q = {}> {
  /**
   * A message with its own payload and a pure transition. The transition also receives the props
   * and the latest query results.
   */
  on<const P extends Fields>(
    payload: P,
    update: (
      state: State<F>,
      message: State<P>,
      props: State<PR>,
      queries: QueryResults<Q>,
    ) => State<F>,
  ): Operation<State<F>, State<PR>, E, P, Payload<P>, never, Q>
  /** Replaces one field with the action's argument. Does nothing more if the value is the same. */
  set<K extends Field<F>>(
    field: K,
  ): Operation<State<F>, State<PR>, E, { value: F[K] }, [value: State<F>[K]], never, Q>
  /**
   * Restores one field to its initial value, which `.init()` may compute from the props. Does
   * nothing more if it already has it.
   */
  reset(field: Field<F>): Operation<State<F>, State<PR>, E, {}, [], never, Q>
}

interface Parts {
  payload: Fields
  args: (...args: any[]) => unknown
  update: (state: any, message: any, props: any, queries: any) => unknown
  whenChanged: boolean
  commands?: AnyOperation["commands"]
  emits?: AnyOperation["emits"]
  lists?: AnyOperation["lists"]
}

// An operation is immutable: run and emit return a new one. Its precise type is stated by Helpers,
// which TypeScript cannot follow through the generic payload and field schemas.
function operation({ commands = [], emits = [], lists = [], ...parts }: Parts): any {
  const next = (changed: Partial<Parts>) =>
    operation({ ...parts, commands, emits, lists, ...changed })
  return {
    ...parts,
    commands,
    emits,
    lists,
    run: (command: AnyOperation["commands"][number]) => next({ commands: [...commands, command] }),
    emit: (tag: string, payload: AnyOperation["emits"][number]["payload"]) =>
      next({ emits: [...emits, { tag, payload }] }),
    loadMore: (query: string) => next({ lists: [...lists, { issue: "loadMore", query }] }),
    reload: (query: string) => next({ lists: [...lists, { issue: "reset", query }] }),
  }
}

function replaceField<S, K extends keyof S>(state: S, key: K, value: S[K]): S {
  if (Object.is(state[key], value)) {
    return state
  }
  return { ...state, [key]: value }
}

export function helpers<F extends Fields, PR extends Fields, E extends Cases, Q>(
  model: Model<F>,
  init: ((props: State<PR>) => State<F>) | undefined,
): Helpers<F, PR, E, Q> {
  // What a field starts as: the model's own value, or the one computed from the props.
  const initial = (props: State<PR>) => (init ? init(props) : model.initial)
  return {
    on: (payload, update) =>
      operation({
        payload,
        update,
        whenChanged: false,
        // An action without a payload ignores its arguments, so it can serve directly as an event handler.
        args: (...[message]) => (Object.keys(payload).length ? message : {}),
      }),
    set: (field) =>
      operation({
        payload: { value: model.fields[field] },
        whenChanged: true,
        args: (value) => ({ value }),
        update: (state, message) => replaceField(state, field, message.value),
      }),
    reset: (field) =>
      operation({
        payload: {},
        whenChanged: true,
        args: () => ({}),
        update: (state, _message, props) => replaceField(state, field, initial(props)[field]),
      }),
  }
}
