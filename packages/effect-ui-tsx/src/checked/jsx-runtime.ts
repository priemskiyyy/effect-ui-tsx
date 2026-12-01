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
  InferredRequirements,
} from "src/runtime/vocabulary"
import type { ActionMessage, JSX as RuntimeJSX } from "src/runtime/jsx"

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

// Any feature's message, as built by its action constructors. Markup outside a feature's own view
// is checked against it, as all JSX is without the checker.
export type { ActionMessage }
// The message a context's handlers return, read off the context argument, so that it is never
// inferred from the handlers themselves.
type MessageOf<C> = C extends Context<infer Msg> ? Msg : never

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

// What a whole child union requires, such as `children?: JSX.Child`, or the fallback TypeScript
// gives the children after an invalid one: read off its Node, rather than from each kind of child in
// turn, which would recurse through its lists forever. A fallback's unknown adds nothing.
type Annotated<X> =
  Extract<X, Node<any>> extends Node<infer R> ? (unknown extends R ? never : R) : never
type Each<X> =
  X extends Node<infer R>
    ? R
    : X extends ReadonlyArray<infer Entry>
      ? RequirementsOf<Entry>
      : X extends (host: never) => infer Built
        ? View.Requirements<Built>
        : never

/** What a child requires. */
export type RequirementsOf<X> = [Content<never>] extends [X] ? Annotated<X> : Each<X>

type Keyed = { key?: string | number }
// What content passed as a prop is. It belongs to the view that passes it, which renders it with
// its own host, so it is checked to need nothing.
type Passed = Content<never>

/** `<tag …>…</tag>`: a tag of the Effect UI vocabulary. */
export declare function el<
  X extends Context<any>,
  K extends Tag,
  const C extends ReadonlyArray<Content>,
>(
  context: X,
  tag: K,
  props: ElementProps<K, MessageOf<X>> & Keyed & { children?: Passed },
  ...children: C & (K extends Html.VoidTag ? readonly [] : unknown)
): Node<RequirementsOf<C[number]>>

/** `<my-element …>…</my-element>`: a custom element. */
export declare function custom<X extends Context<any>, const C extends ReadonlyArray<Content>>(
  context: X,
  tag: `${string}-${string}`,
  props: CustomElementProps<MessageOf<X>> & Keyed & { children?: Passed },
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
export type TagProps<T, Msg> = T extends Tag
  ? ElementProps<T, Msg> & Keyed & { children?: Passed }
  : T extends AnyComponent
    ? ComponentProps<T, Msg, Node<never>, Passed> & Keyed
    : T extends (props: infer Props) => unknown
      ? Props & Keyed
      : never
/** What a tag that is a component or a function view requires. */
export type TagNode<T> = T extends Tag
  ? Node<never>
  : T extends AnyComponent
    ? // Without inferred requirements, the props already reject a component that needs something,
      // so the element carries nothing and the error is reported once.
      Node<InferredRequirements extends true ? ComponentRequirements<T> : never>
    : T extends (props: never) => infer Returned
      ? Returned
      : never

/** `<Search …/>`: a component, a function view, or a tag chosen at run time, used as a tag. */
export declare function tag<X extends Context<any>, const T>(
  context: X,
  tag: T,
  // The tag alone says what it is. Inferring it from the props as well would make TypeScript try
  // every tag of the vocabulary, a union too complex to represent, when a handler is a function.
  props: NoInfer<TagProps<T, MessageOf<X>>>,
): TagNode<T>

/**
 * A feature's view, typed by its annotation without losing what it returns. The checker reads
 * `const V: View<C> = (…) => …` as `const V = view<View<C>>()((…) => …)`, which keeps the
 * annotation on its line and the view's own return type, as `satisfies` would.
 */
export declare function view<T>(): <F extends T>(view: F) => F

/** `<>…</>`: a fragment. */
export declare function fragment<X extends Context<any>, const C extends ReadonlyArray<Content>>(
  context: X,
  ...children: C
): Node<RequirementsOf<C[number]>>

type Written<B> = B extends Node<unknown> ? RequirementsOf<B> : View.Requirements<B>
// What a builder child is: one that requires something is only a child where the project infers
// requirements, as for a tag.
type Built<R> = [R] extends [never]
  ? Node<never>
  : InferredRequirements extends true
    ? Node<R>
    : { "Provide this component's Layers with Component.provide before using it": R }
/** `{(host) => …}`: a child written with the Effect UI builder. What it builds still counts. */
export declare function build<
  X extends Context<any>,
  B extends View.Input<MessageOf<X>, unknown> | Content,
>(context: X, write: (host: Html.H<MessageOf<X>>) => B): Built<Written<B>>

// Code that calls the runtime directly, instead of through JSX, keeps its own types.
export { Fragment, createElement, jsx, jsxs } from "src/runtime/jsx-runtime"

/** Runs a view against a host: a checked element that needs nothing, or one the runtime built. */
export declare function render<M>(
  element: Node<never> | RuntimeJSX.Element,
  host: Html.H<M>,
): View.Content<M>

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
