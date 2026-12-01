import type { Component, View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type {
  AnyComponent,
  Attributes as TagAttributes,
  ComponentProps,
  CustomElementProps,
  ElementProps,
  Events as TagEvents,
  Tag,
} from "src/runtime/vocabulary"

// What effect-ui-tsx-check checks a view against. It translates each JSX element into a call of
// the functions below, which exist only as types. TypeScript cannot follow what a component
// requires through JSX, but it follows it through these calls: each element returns a Node that
// carries what everything inside it requires, and each handler is checked against the message of
// the feature whose view it is in.

declare const requirements: unique symbol
/** An element as the checker reads it, carrying `R`: what everything inside it requires. */
export interface Node<out R> {
  readonly [requirements]: R
}

declare const context: unique symbol
/** Where markup is written: in a feature's view, its handlers return the feature's `Msg`. */
export interface Context<Msg> {
  readonly [context]: Msg
}

/** Any feature's message. Markup outside a feature's own view is checked against it. */
export interface ActionMessage {
  readonly _tag: string
}
/** The context of markup outside a feature's view, such as a function view. */
export type Loose = Context<ActionMessage>

/** A child of an element. What it requires is `R`. */
export type Content<R = unknown> =
  | Node<R>
  // The place a feature's view puts one of its slots.
  | View.Outlet
  | string
  | number
  | boolean
  | null
  | undefined
  | ((host: never) => unknown)
  | Contents<R>
/** A list of children, such as the result of `map`. An interface, so TypeScript reads it lazily. */
export interface Contents<R = unknown> extends ReadonlyArray<Content<R>> {}

/** What a child requires. */
export type RequirementsOf<X> =
  X extends Node<infer R>
    ? R
    : X extends ReadonlyArray<infer Entry>
      ? // A list TypeScript only knows as "any children", as after an invalid child, adds nothing.
        Contents extends X
        ? never
        : RequirementsOf<Entry>
      : X extends (host: never) => infer Built
        ? View.Requirements<Built>
        : never

type Keyed = { key?: string | number }
// What content passed as a prop is. It belongs to the view that passes it, which renders it with
// its own host, so it is checked to need nothing.
type Passed = Content<never>

/** `<tag …>…</tag>`: a tag of the Effect UI vocabulary. */
export declare function el<Msg, K extends Tag, const C extends ReadonlyArray<Content>>(
  context: Context<Msg>,
  tag: K,
  props: ElementProps<K, NoInfer<Msg>> & Keyed & { children?: Passed },
  ...children: C & (K extends Html.VoidTag ? readonly [] : unknown)
): Node<RequirementsOf<C[number]>>

/** `<my-element …>…</my-element>`: a custom element. */
export declare function custom<Msg, const C extends ReadonlyArray<Content>>(
  context: Context<Msg>,
  tag: `${string}-${string}`,
  props: CustomElementProps<NoInfer<Msg>> & Keyed & { children?: Passed },
  ...children: C
): Node<RequirementsOf<C[number]>>

type ComponentRequirements<C> =
  C extends Component.Headless<
    infer _Props,
    infer _Events,
    infer _Parts,
    infer R,
    infer _Receives,
    infer _Shares,
    infer _SharedValue,
    infer _Reports,
    infer _Keys
  >
    ? R
    : C extends Component.Lazy<infer _Props, infer _Events, infer R, infer _Slot>
      ? R
      : Component.Requirements<C>
/** The props of a tag that is a component or a function view. */
export type TagProps<T, Msg> = T extends AnyComponent
  ? ComponentProps<T, Msg, Node<never>, Passed> & Keyed
  : T extends (props: infer Props) => unknown
    ? Props & Keyed
    : never
/** What a tag that is a component or a function view requires. */
export type TagNode<T> = T extends AnyComponent
  ? Node<ComponentRequirements<T>>
  : T extends (props: never) => infer Returned
    ? Returned
    : never

/** `<Search …/>`: a component, or a function view, used as a tag. */
export declare function tag<Msg, T>(
  context: Context<Msg>,
  tag: T,
  props: TagProps<T, NoInfer<Msg>>,
): TagNode<T>

/** `<>…</>`: a fragment. */
export declare function fragment<Msg, const C extends ReadonlyArray<Content>>(
  context: Context<Msg>,
  ...children: C
): Node<RequirementsOf<C[number]>>

type Written<B> = B extends Node<unknown> ? RequirementsOf<B> : View.Requirements<B>
/** `{(host) => …}`: a child written with the Effect UI builder. What it builds still counts. */
export declare function build<Msg, B extends View.Input<NoInfer<Msg>, unknown> | Content>(
  context: Context<Msg>,
  write: (host: Html.H<NoInfer<Msg>>) => B,
): Node<Written<B>>

// Code that calls the runtime directly, instead of through JSX, keeps its own types.
export { Fragment, createElement, jsx, jsxs } from "src/runtime/jsx-runtime"

/** Runs a view against a host. The checker reads it as taking an element that needs nothing. */
export declare function render<M>(element: Node<never>, host: Html.H<M>): View.Content<M>

export declare namespace JSX {
  /** An element. Annotated this way, it needs no service: a component in it is provided first. */
  type Element = Node<never>
  /** A child. Annotated this way, it needs no service. */
  type Child = Content<never>
  interface Attributes extends TagAttributes {}
  type Events<K extends Tag> = TagEvents<K, ActionMessage>
  type Elements = {
    [K in Tag]: ElementProps<K, ActionMessage> & {
      children?: K extends Html.VoidTag ? never : Child
    }
  }
  type IntrinsicElements = Elements & {
    [custom: `${string}-${string}`]: CustomElementProps<ActionMessage> & { children?: Child }
  }
}
