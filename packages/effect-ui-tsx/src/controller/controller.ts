import type { Command, Component, Subscription, UiSchema, View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { helpers, type AnyOperation, type Cases, type Helpers } from "src/controller/operation"
import type {
  Keyed,
  KeyedDeclarations,
  Queries,
  QueryDeclarations,
  QueryResults,
  Single,
} from "src/controller/queries"
import type { Fields, Model, State } from "src/model/model"

/** The tagged union of a controller's messages. */
export type Message<O> = {
  [K in keyof O & string]: O[K] extends { payload: infer P extends Fields }
    ? { readonly _tag: K } & State<P>
    : never
}[keyof O & string]
/** The union of the commands a controller's operations run. */
export type CommandOf<O> = {
  [K in keyof O]: O[K] extends { commands: ReadonlyArray<(...args: never[]) => infer C> }
    ? C
    : never
}[keyof O]

/** The message each action builds, by action name. Subscriptions send these. */
export type Messages<O> = {
  [K in keyof O & string]: O[K] extends { args: (...args: infer Args) => unknown }
    ? (...args: Args) => Extract<Message<O>, { readonly _tag: K }>
    : never
}
/** The components a feature embeds without providing their Layers itself, by name. */
export type Components = Record<string, Component.Any>
// The same component with nothing left to provide, which is what makes it usable as a tag. Its
// requirements have become the embedding feature's own.
type Embedded<C> =
  C extends Component.Component<
    infer Name,
    infer Props,
    infer Model,
    infer Message,
    infer Events,
    infer _Requirements,
    infer Elements,
    infer QueryList,
    infer Slot
  >
    ? Component.Component<Name, Props, Model, Message, Events, never, Elements, QueryList, Slot>
    : never
export type EmbeddedAll<Parts> = { readonly [Name in keyof Parts]: Embedded<Parts[Name]> }
type RequiredBy<Parts> = { [Name in keyof Parts]: Component.Requirements<Parts[Name]> }[keyof Parts]

/** The owners of shared state a feature reads, by the name it reads each under. */
export type Reads = Readonly<Record<string, Component.Shared.Owner>>

// What a feature's head and subscriptions are declared from.
type Shown<F extends Fields, PR extends Fields, Q> = {
  state: State<F>
  props: State<PR>
  queries: QueryResults<Q>
}
type Current<F extends Fields, PR extends Fields, O, Q> = Shown<F, PR, Q> & { action: Messages<O> }
type Declared<Sub> = ReadonlyArray<Sub | false | null | undefined>
// A list with nothing but switched-off entries gives TypeScript no subscription to read from.
type Known<R> = unknown extends R ? never : R
type HeadEntries = ReadonlyArray<View.HeadEntry<Html.Elements>>

// Reports a misnamed or misbuilt operation at its own property.
type Checked<O> = {
  [K in keyof O]: K extends UiSchema.TaggedEnum.ReservedTag
    ? "This action name is reserved by Effect UI"
    : O[K] extends AnyOperation
      ? [CommandOf<Pick<O, K>>] extends [Command.Command<Message<O> | Component.Noop, unknown>]
        ? O[K]
        : "A command must resolve to one of this controller's messages"
      : "Build each operation with on, set or reset"
}
// A parent passes props to a child tag next to its key and its on… event handlers.
type PropNames<P> = {
  [K in keyof P]: K extends "key" | "children" | "fallback" | "slots" | "view" | "keepAlive"
    ? "This prop name is taken by JSX"
    : K extends `on${infer Rest}`
      ? Rest extends "" | Uncapitalize<Rest>
        ? P[K]
        : Rest extends Capitalize<Rest>
          ? "A prop cannot be named like an event handler"
          : P[K]
      : P[K]
}
type Unreserved<E> = {
  [K in keyof E]: K extends "failure" | "Failure"
    ? "A tag already uses onFailure for a failed child"
    : K extends UiSchema.TaggedEnum.ReservedTag
      ? "This event name is reserved by Effect UI"
      : E[K]
}

/** A model together with the messages that change it, and what the feature takes and reports. */
export interface Controller<
  F extends Fields,
  PR extends Fields,
  E extends Cases,
  O,
  Slot extends string = never,
  SR = never,
  Q = {},
  Parts = {},
  Rd = {},
> {
  model: Model<F>
  props: PR
  events: E
  init: ((props: State<PR>) => State<F>) | undefined
  restore: false | ((state: State<F>, props: State<PR>) => State<F>) | undefined
  slots: ReadonlyArray<Slot>
  components: Parts
  reads: Rd
  queries: Readonly<Record<string, object>>
  head: ((shown: Shown<F, PR, Q>) => HeadEntries) | undefined
  operations: O
  /** The action to send when a query's result changes, by query name, if any is declared. */
  changes:
    | ((current: { action: Messages<O> }) => Readonly<Record<string, (result: never) => unknown>>)
    | undefined
  /** The subscriptions the feature wants for its current state and props, if it declares any. */
  subscribed:
    | ((current: Current<F, PR, O, Q>) => Declared<Subscription.Subscription<any, SR>>)
    | undefined
}

/** A controller whose actions are named. It may still declare subscriptions that send them. */
export interface ActionsController<
  F extends Fields,
  PR extends Fields,
  E extends Cases,
  O,
  Slot extends string,
  Q,
  Parts,
  Rd,
> extends Controller<
  F,
  PR,
  E,
  O,
  Slot,
  RequiredBy<Parts> | Component.SharedRequirements<Rd>,
  Q,
  Parts,
  Rd
> {
  /**
   * Declares what the feature listens to while it is mounted, from its state and props: a stream
   * made with `Subscription.make`, or a document or window event. An entry that is `false` is off.
   * Each subscription sends the feature's own actions.
   */
  /**
   * Sends an action when a query's result changes, for a transition that has to react to it, such
   * as moving focus once a load fails. Showing a result needs none of this: the view reads it.
   */
  queryChanges(
    react: (current: { action: Messages<O> }) => {
      readonly [Name in keyof Q]?: (result: QueryResults<Q>[Name]) => Message<O>
    },
  ): ActionsController<F, PR, E, O, Slot, Q, Parts, Rd>
  subscriptions<Sub extends Subscription.Subscription<Message<O>, any> = never>(
    declare: (current: Current<F, PR, O, Q>) => Declared<Sub>,
  ): Controller<
    F,
    PR,
    E,
    O,
    Slot,
    RequiredBy<Parts> | Component.SharedRequirements<Rd> | Known<Subscription.Requirements<Sub>>,
    Q,
    Parts,
    Rd
  >
}

export interface ControllerBuilder<
  F extends Fields,
  PR extends Fields,
  E extends Cases,
  Slot extends string = never,
  Q = {},
  Parts = {},
  Rd = {},
> {
  /** Declares what the parent passes in: an Effect schema for each prop. */
  props<const P extends Fields>(
    props: P & PropNames<P>,
  ): ControllerBuilder<F, P, E, Slot, Q, Parts, Rd>
  /** Declares what the feature reports to its parent: a payload for each event. */
  events<const Ev extends Cases>(
    events: Ev & Unreserved<Ev>,
  ): ControllerBuilder<F, PR, Ev, Slot, Q, Parts, Rd>
  /** Computes the initial state from the props the feature mounts with. */
  init(init: (props: State<PR>) => State<F>): ControllerBuilder<F, PR, E, Slot, Q, Parts, Rd>
  /**
   * Says what the router saves of this feature's state when the user leaves a page, to bring back
   * on Back and Forward. By default it saves all of it. Return the state without what must not
   * come back, such as a password or a flag for a request that is no longer running, or pass
   * `false` to start over each time.
   */
  restore(
    save: false | ((state: State<F>, props: State<PR>) => State<F>),
  ): ControllerBuilder<F, PR, E, Slot, Q, Parts, Rd>
  /**
   * Names the slots a parent may fill with its own markup. The view places each one where it
   * belongs. A slot named `children` is filled by the children of the feature's tag.
   */
  slots<const Name extends string>(
    ...names: ReadonlyArray<Name>
  ): ControllerBuilder<F, PR, E, Name, Q, Parts, Rd>
  /**
   * Declares the data the feature shows, by name. Effect UI fetches each query with the args its
   * entry returns, keeps the latest result beside the model, and renders again when it changes.
   * The view reads the results as `queries`.
   */
  queries<Next extends Queries>(
    queries: QueryDeclarations<F, PR, Next, Q>,
  ): ControllerBuilder<F, PR, E, Slot, Q & Single<Next>, Parts, Rd>
  /**
   * Declares queries read once for each of several args, such as one user per id in a list. The
   * view reads each as a list of entries, one per args, each with its own result.
   */
  keyedQueries<Next extends Queries>(
    queries: KeyedDeclarations<F, PR, Next, Q>,
  ): ControllerBuilder<F, PR, E, Slot, Q & Keyed<Next>, Parts, Rd>
  /**
   * Declares components the feature embeds while leaving their Layers to whoever mounts it. What
   * they require becomes a requirement of this feature, and the view receives them as
   * `components`, ready to use as tags. Use it to provide a Layer once, where the feature is
   * mounted, instead of on each child.
   */
  components<const Next extends Components>(
    components: Next,
  ): ControllerBuilder<F, PR, E, Slot, Q, Next, Rd>
  /**
   * Declares the shared state the feature reads, by name. An owner is a component that shares its
   * state with everything inside it, or an atom shared with `UiAtom.share`. The view reads each
   * value as `reads.name`, and renders again when it changes.
   */
  reads<const Next extends Reads>(reads: Next): ControllerBuilder<F, PR, E, Slot, Q, Parts, Next>
  /**
   * Declares what the feature puts in the document head, such as the title, from its state, props
   * and query results.
   */
  head(
    head: (shown: Shown<F, PR, Q>) => HeadEntries,
  ): ControllerBuilder<F, PR, E, Slot, Q, Parts, Rd>
  /**
   * Names each message and says how it changes the model, which finishes the controller. Every key
   * of the returned object becomes a message tag and an action of the same name in the view.
   */
  // O is unconstrained so that run() infers its command from its argument alone. Checked<O> verifies it.
  actions<O>(
    configure: (helpers: Helpers<F, PR, E, Q>) => O & Checked<NoInfer<O>>,
  ): ActionsController<F, PR, E, O, Slot, Q, Parts, Rd>
}

// What the steps before .actions() have declared so far.
interface Declarations {
  props: Fields
  events: Cases
  slots: ReadonlyArray<string>
  components: Components
  reads: Reads
  queries: Record<string, object>
  head: ((shown: any) => HeadEntries) | undefined
  init: ((props: any) => unknown) | undefined
  restore: false | ((state: any, props: any) => unknown) | undefined
}

/**
 * Starts a feature's controller from its model. Declare `.props()`, `.events()`, `.slots()`,
 * `.queries()`, `.head()` and `.init()` as needed, then finish with `.actions()`.
 * `.subscriptions()` may follow it.
 */
export function controller<F extends Fields>(model: Model<F>): ControllerBuilder<F, {}, {}> {
  // Each step returns a new builder, so the type parameters it widens are stated by the interface.
  const builder = (declared: Declarations): ControllerBuilder<F, any, any, any, any, any, any> => ({
    props: (props) => builder({ ...declared, props }),
    events: (events) => builder({ ...declared, events }),
    slots: (...slots) => builder({ ...declared, slots }),
    components: (components) => builder({ ...declared, components }),
    reads: (reads) => builder({ ...declared, reads }),
    queries: (queries) => builder({ ...declared, queries: { ...declared.queries, ...queries } }),
    // Effect UI tells the two kinds apart by the name of the entry's query field.
    keyedQueries: (queries) =>
      builder({
        ...declared,
        queries: {
          ...declared.queries,
          ...Object.fromEntries(
            Object.entries<{ query: unknown; args: unknown }>(queries).map(
              ([name, { query, args }]) => [name, { queryMany: query, args }],
            ),
          ),
        },
      }),
    head: (head) => builder({ ...declared, head }),
    init: (init) => builder({ ...declared, init }),
    restore: (restore) => builder({ ...declared, restore }),
    actions: (configure) => {
      // Both steps after .actions() return the controller with one more thing declared.
      const finish = (finished: object): any => ({
        ...finished,
        queryChanges: (changes: unknown) => finish({ ...finished, changes }),
        subscriptions: (subscribed: unknown) => ({ ...finished, subscribed }),
      })
      return finish({
        ...declared,
        model,
        operations: configure(helpers(model, declared.init as never)),
        changes: undefined,
        subscribed: undefined,
      })
    },
  })
  return builder({
    props: {},
    events: {},
    slots: [],
    components: {},
    reads: {},
    queries: {},
    head: undefined,
    init: undefined,
    restore: undefined,
  }) as ControllerBuilder<F, {}, {}>
}
