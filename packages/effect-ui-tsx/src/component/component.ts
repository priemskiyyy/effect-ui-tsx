import { UiSchema, type Command, type Component, type View as ViewModule } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { CommandOf, Controller, Message, EmbeddedAll } from "src/controller/controller"
import type { AnyOperation, Cases, EventOf } from "src/controller/operation"
import type { QueryResults } from "src/controller/queries"
import type { Fields, State } from "src/model/model"
import { render, type ActionMessage, type JSX } from "src/runtime/jsx-runtime"

// A query entry as a controller holds it, before its args are read from the current state.
type AnyQuery = { args: (shown: object) => unknown }

/** What a view receives, with the actions typed as `Action`. The checker types them per feature. */
export type FeatureProps<
  F extends Fields,
  PR extends Fields,
  Slot extends string,
  Q,
  Parts,
  Rd,
  Action,
> = {
  state: State<F>
  props: State<PR>
  /** The shared state the feature reads, by the name it declared each under. */
  reads: Component.SharedValues<Rd>
  /** The components the feature declared, ready to use as tags. */
  components: EmbeddedAll<Parts>
  /** The latest result of each query the feature declares. */
  queries: QueryResults<Q>
  /** Where the parent's content for each declared slot goes. Place each one once. */
  slots: { readonly [Name in Slot]: ViewModule.Outlet }
  action: Action
  /**
   * An id unique to this instance of the feature, the same on the server and in the browser: for
   * a label's for, or the name of a native scroll view an animation follows.
   */
  id: (name: string, key?: string | number) => string
}
export type Props<
  F extends Fields,
  PR extends Fields,
  O,
  Slot extends string,
  Q,
  Parts,
  Rd,
> = FeatureProps<
  F,
  PR,
  Slot,
  Q,
  Parts,
  Rd,
  {
    [K in keyof O]: O[K] extends { args: (...args: infer Args) => unknown }
      ? (...args: Args) => ActionMessage
      : never
  }
>
/**
 * What a controller's view receives: the current `state`, the `props` from the parent, one
 * `action` per message and the `slots` it declared. Use `ViewProps<typeof myController>["action"]` to pass the actions on to a
 * function view.
 */
export type ViewProps<C> =
  C extends Controller<
    infer F,
    infer PR,
    any,
    infer O,
    infer Slot,
    any,
    infer Q,
    infer Parts,
    infer Rd
  >
    ? Props<F, PR, O, Slot, Q, Parts, Rd>
    : never
/**
 * Any feature or Effect UI component that needs no Layer, by its props and the events it reports.
 * It types code that mounts components it does not know, such as an island in another framework.
 */
export type Mountable<Props = {}, Events = never> = Component.Members<
  string,
  Props,
  any,
  any,
  Events,
  never,
  Html.Elements,
  any
>

/** The view of a controller: `const MyView: View<typeof myController> = ({ state, action }) => …` */
export type View<C> = (props: ViewProps<C>) => JSX.Element

/** Assembles a controller and its view into an ordinary Effect UI component. */
export function component<
  const Name extends string,
  F extends Fields,
  PR extends Fields,
  E extends Cases,
  O,
  Slot extends string = never,
  SR = never,
  Q = {},
  Parts = {},
  Rd = {},
>(options: {
  name: Name
  controller: Controller<F, PR, E, O, Slot, SR, Q, Parts, Rd>
  view: (
    props: Props<
      NoInfer<F>,
      NoInfer<PR>,
      NoInfer<O>,
      NoInfer<Slot>,
      NoInfer<Q>,
      NoInfer<Parts>,
      NoInfer<Rd>
    >,
  ) => JSX.Element
}): Component.Component<
  Name,
  State<PR>,
  State<F>,
  Message<O>,
  EventOf<E>,
  Command.Requirements<CommandOf<O>> | SR | Component.QueryServices<Q>,
  Html.Elements,
  Q,
  Slot
> {
  return assemble(Html.component, render, options)
}

// What assemble reads from the host Effect UI gives a view: the helper of any element set.
interface ViewHost {
  readonly props: object
  readonly slots: object
  readonly queries: object
  readonly reads: object
  readonly id: (name: string, key?: string | number) => string
}

// An element set's way to define a component, and to draw a JSX view on its host.
type Define = Component.Define<any>
type Draw = (element: never, host: never) => unknown

/**
 * Assembles a controller and its view with an element set's `component` and `render`: HTML's on
 * the web, native views' on a phone. The element set's `component` function types the result.
 */
export function assemble(
  define: Define,
  draw: Draw,
  options: {
    name: string
    controller: Controller<any, any, any, any, any, any, any, any, any>
    view: (props: never) => unknown
  },
): any {
  const { model, operations, props, events, init, slots, subscribed, head } = options.controller
  // What the controller's functions read: the state, the props and the queries' results.
  type Shown = { model: object; props: object; queries: QueryResults<any> }
  const shown = ($: Shown) => ({ state: $.model, props: $.props, queries: $.queries })
  const table = <A>(entry: (operation: AnyOperation, key: string) => A) =>
    Object.fromEntries(
      Object.entries(operations as Record<string, AnyOperation>).map(([key, value]) => [
        key,
        entry(value, key),
      ]),
    )
  // The tables below are assembled from the controller's keys at runtime, so Effect UI cannot infer
  // them. The element set's component function states the same types.
  const message: any = UiSchema.TaggedEnum(table((operation) => operation.payload) as never)
  const event: any = UiSchema.TaggedEnum(events as never)
  const action = table(
    (operation, key) =>
      (...args: unknown[]) =>
        message[key](operation.args(...args)),
  )
  // Effect UI names the model where a feature says state. A query with a declared reaction gets
  // it as its onChange.
  const reactions = options.controller.changes?.({ action: action as never }) ?? {}
  const queries = Object.entries(options.controller.queries as Record<string, AnyQuery>).map(
    ([name, entry]) => [
      name,
      {
        ...entry,
        args: ($: Shown) => entry.args(shown($)),
        ...(reactions[name] && { onChange: reactions[name] }),
      },
    ],
  )
  const definition: any = define({
    name: options.name,
    props: Schema.Struct(props) as never,
    model: Schema.Struct(model.fields) as never,
    message,
    events: event,
    // Effect UI gives the view its outlets only when the definition names slots.
    ...(slots.length > 0 && { slots }),
    ...(queries.length > 0 && { queries: Object.fromEntries(queries) }),
    ...(options.controller.restore !== undefined && { restore: options.controller.restore }),
    ...(Object.keys(options.controller.reads as object).length > 0 && {
      reads: options.controller.reads as never,
    }),
  })
  type Step = Component.Step<unknown, unknown, never> & { props: unknown; queries: never }
  return definition.make({
    init: ($: { props: object }) => (init ? init($.props) : model.initial),
    update: table((operation) => (step: Step, received: never) => {
      const { props, queries } = step
      const next = operation.update(step.model, received, props, queries)
      if (operation.whenChanged && next === step.model) {
        return next
      }
      const commands = operation.commands.map((make) => make(next, received, props, queries))
      const emitted = operation.emits.flatMap(({ tag, payload }) => {
        const reported = payload(next, received, props, queries)
        return reported === undefined ? [] : [event[tag](reported)]
      })
      const settled = step
        .set(next)
        .run(...(commands as never[]))
        .emit(...(emitted as never[]))
      // An infinite query is asked for its next page, or to start over, by name.
      return operation.lists.reduce((asked: any, { issue, query }) => asked[issue](query), settled)
    }),
    // The subscriptions are declared again from each new state. Effect UI keeps the ones whose
    // key is unchanged running.
    subscriptions:
      subscribed && (($: Shown) => subscribed({ ...shown($), action: action as never })),
    head: head && (($: Shown) => head(shown($))),
    view: definition.view((host: ViewHost, state: object) =>
      draw(
        options.view({
          state,
          action,
          props: host.props,
          slots: host.slots,
          queries: host.queries,
          components: options.controller.components,
          reads: host.reads,
          id: (name: string, key?: string | number) => host.id(name, key),
        } as never) as never,
        host as never,
      ),
    ),
  })
}

/**
 * Declares a feature for the effect-ui-tsx compiler, in the feature's `module.ts`. The compiler
 * finds the model, controller and view by convention, or uses the ones named here, and generates
 * the module that assembles them. Imports of `./module` resolve to that generated module.
 */
export function module<
  const Options extends { name: string; controller?: unknown; view?: unknown },
>(options: Options): Options {
  return options
}
