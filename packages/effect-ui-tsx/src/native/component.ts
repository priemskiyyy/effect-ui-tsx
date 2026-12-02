import type { Command, Component } from "@effect/ui"
import * as Native from "@effect/ui-native/Native"
import { assemble, type Props, type ViewProps } from "src/component/component"
import type { CommandOf, Controller, Message } from "src/controller/controller"
import type { Cases, EventOf } from "src/controller/operation"
import type { Fields, State } from "src/model/model"
import { render, type JSX } from "src/native/runtime/jsx-runtime"

export type { ViewProps }

/**
 * Any feature or Effect UI component of the native element set that needs no Layer, by its props
 * and the events it reports, such as the root an app registers.
 */
export type Mountable<Props = {}, Events = never> = Component.Members<
  string,
  Props,
  any,
  any,
  Events,
  never,
  Native.Elements,
  any
>

/** The view of a controller, in native views: `const MyView: View<typeof myController> = …` */
export type View<C> = (props: ViewProps<C>) => JSX.Element

/**
 * Assembles a controller and its view into an Effect UI component of native views, which
 * `@effect/ui-native` draws through React Native's Fabric, without React.
 */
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
  Native.Elements,
  Q,
  Slot
> {
  return assemble(Native.component, render, options)
}
