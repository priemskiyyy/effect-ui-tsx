import type { Command, Component } from "@effect/ui"
import type * as Native from "@effect/ui-native/Native"
import type { Actions } from "src/checked/component"
import type { Context, RequirementsOf } from "src/checked/core"
import type { FeatureProps } from "src/component/component"
import type { CommandOf, Controller, Message } from "src/controller/controller"
import type { Cases, EventOf } from "src/controller/operation"
import type { Fields, State } from "src/model/model"
import type { ActionMessage } from "src/runtime/jsx"

// The native feature API as effect-ui-tsx-check reads it: the view and its context as on the web,
// and a component of native views that requires what its view requires as well.
export type { View, ViewProps } from "src/checked/component"
export type { Mountable } from "src/native/component"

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
      Actions<NoInfer<O>>
    >,
    context: Context<Message<NoInfer<O>> & ActionMessage>,
  ) => V
}): Component.Component<
  Name,
  State<PR>,
  State<F>,
  Message<O>,
  EventOf<E>,
  Command.Requirements<CommandOf<O>> | SR | Component.QueryServices<Q> | RequirementsOf<V>,
  Native.Elements,
  Q,
  Slot
>
