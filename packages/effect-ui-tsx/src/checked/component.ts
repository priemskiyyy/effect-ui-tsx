import type { Command, Component } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { Content, Context, RequirementsOf } from "src/checked/jsx-runtime"
import type { FeatureProps } from "src/component/component"
import type { CommandOf, Controller, Message, Messages } from "src/controller/controller"
import type { Cases, EventOf } from "src/controller/operation"
import type { Fields, State } from "src/model/model"

// The feature API as effect-ui-tsx-check reads it. A view's actions return the feature's own
// messages, a view also receives the context its markup is written in, and a component requires
// what its view requires as well as what its controller does.

/** What a controller's view receives, with each action returning the feature's own message. */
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
    ? FeatureProps<F, PR, Slot, Q, Parts, Rd, Messages<O>>
    : never

/** The view of a controller. Its markup is checked against the feature's own message. */
export type View<C> =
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
    ? (
        props: FeatureProps<F, PR, Slot, Q, Parts, Rd, Messages<O>>,
        context: Context<Message<O>>,
      ) => Content
    : never

/** Assembles a controller and its view. The component requires what its view requires too. */
export declare function component<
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
  V = never,
>(options: {
  name: Name
  controller: Controller<F, PR, E, O, Slot, SR, Q, Parts, Rd>
  view: (
    props: FeatureProps<
      NoInfer<F>,
      NoInfer<PR>,
      NoInfer<Slot>,
      NoInfer<Q>,
      NoInfer<Parts>,
      NoInfer<Rd>,
      Messages<NoInfer<O>>
    >,
    context: Context<Message<NoInfer<O>>>,
  ) => V
}): Component.Component<
  Name,
  State<PR>,
  State<F>,
  Message<O>,
  EventOf<E>,
  Command.Requirements<CommandOf<O>> | SR | Component.QueryServices<Q> | RequirementsOf<V>,
  Html.Elements,
  Q,
  Slot
>
