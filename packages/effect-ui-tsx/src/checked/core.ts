import type { Component, View } from "@effect/ui"
import type { ComponentProps, InferredRequirements } from "src/runtime/vocabulary"
import type { ActionMessage } from "src/runtime/jsx"

// What effect-ui-tsx-check checks a view against, whatever the element set. It translates each JSX
// element into a call of the functions below and of its element set's runtime, which exist only as
// types. TypeScript cannot follow what a component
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
export type MessageOf<C> = C extends Context<infer Msg> ? Msg : never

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

/** A child that is no bare text, such as what a native `view` holds. What it requires is `R`. */
export type ViewContent<R = unknown> =
  | Node<R>
  | View.Outlet
  | boolean
  | null
  | undefined
  | ((host: never) => unknown)
  | ViewContents<R>
/** A list of view children, such as the result of `map`. */
export interface ViewContents<R = unknown> extends ReadonlyArray<ViewContent<R>> {}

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

/**
 * What a child requires. A union as wide as any view content, such as `JSX.Child`, is read off its
 * Node, as it lists itself.
 */
export type RequirementsOf<X> = [ViewContent<never>] extends [X] ? Annotated<X> : Each<X>

export type Keyed = { key?: string | number }
// What content passed as a prop is. It belongs to the view that passes it, which renders it with
// its own host, so it is checked to need nothing.
export type Passed = Content<never>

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
/** The props of a component used as a tag, where content passed to it must need nothing. */
export type TagProps<T, Msg> = ComponentProps<T, Msg, Node<never>, Passed>
/** What a component used as a tag requires. */
export type TagNode<T> = Node<
  // Without inferred requirements, the props already reject a component that needs something, so
  // the element carries nothing and the error is reported once.
  InferredRequirements extends true ? ComponentRequirements<T> : never
>

// Where requirements are inferred, each place a component takes content, such as a slot, its
// children, a fallback or a headless view, is a place to infer what that content requires. The
// content renders with the host of the view that passes it, so what it requires is that view's.
type Props<P, Slots, Children, Fallback, Drawn> = Omit<
  P,
  "slots" | "children" | "fallback" | "view"
> &
  ("slots" extends keyof P
    ? { slots?: { [Name in keyof NonNullable<P["slots" & keyof P]>]?: Slots } }
    : {}) &
  ("children" extends keyof P ? { children?: Children } : {}) &
  (P extends { fallback?: (failure: infer Failure) => unknown }
    ? { fallback?: (failure: Failure) => Fallback }
    : {}) &
  (P extends { view: (parts: infer Parts) => unknown } ? { view: (parts: Parts) => Drawn } : {})
export type ComponentTag<T, Msg> = InferredRequirements extends true
  ? // Content that is not passed is Content, which adds nothing.
    <
      Slots extends Content = Content,
      Children extends Content = Content,
      Fallback extends Content = Content,
      Drawn extends Content = Content,
    >(
      props: Props<ComponentProps<T, Msg, Content, Content>, Slots, Children, Fallback, Drawn>,
    ) => Node<
      | ComponentRequirements<T>
      | RequirementsOf<Slots>
      | RequirementsOf<Children>
      | RequirementsOf<Fallback>
      | RequirementsOf<Drawn>
    >
  : (props: TagProps<T, Msg>) => TagNode<T>

/**
 * `key={…}` on a component or a function view: the key Effect UI tells the child apart by, which
 * is not one of its props. The checker reads it as `{ ...key(…), … }`.
 */
export declare function key(key: string | number): {}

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

export type Written<B> = B extends Node<unknown> ? RequirementsOf<B> : View.Requirements<B>
// What a builder child is: one that requires something is only a child where the project infers
// requirements, as for a tag.
export type Built<R> = [R] extends [never]
  ? Node<never>
  : InferredRequirements extends true
    ? Node<R>
    : { "Provide this component's Layers with Component.provide before using it": R }
