import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type {
  Built,
  ComponentTag,
  Content,
  Context,
  Keyed,
  MessageOf,
  Node,
  Passed,
  RequirementsOf,
  Written,
} from "src/checked/core"
import type {
  AnyComponent,
  Attributes as TagAttributes,
  ComponentProps,
  CustomElementProps,
  ElementProps,
  Events as TagEvents,
  Tag,
} from "src/runtime/vocabulary"
import type { ActionMessage, JSX as RuntimeJSX } from "src/runtime/jsx"

// What effect-ui-tsx-check checks an HTML view against: the shared core, and the elements of the
// HTML vocabulary. Each exists only as a type.
export {
  fragment,
  key,
  view,
  type ActionMessage,
  type Content,
  type Contents,
  type Context,
  type Loose,
  type Node,
  type RequirementsOf,
  type TagNode,
  type TagProps,
} from "src/checked/core"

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

/**
 * A tag as the checker calls it with its props:
 *
 * - a tag of the vocabulary chosen at run time takes its element's props, and its children count
 *   as an element's do
 * - a component takes its props, and what it requires counts where requirements are inferred
 * - a function view is itself, so a generic one infers its type parameters from its props, and one
 *   that takes no props takes an empty object, as JSX gives it
 */
export type Tagged<T, Msg> = T extends Tag
  ? <const Children extends Content = never>(
      props: ElementProps<T, Msg> & { children?: Children },
    ) => Node<RequirementsOf<Children>>
  : T extends AnyComponent
    ? ComponentTag<T, Msg>
    : T extends (...props: infer Parameters) => infer Returned
      ? Parameters extends []
        ? (props: {}) => Returned
        : T
      : never

/**
 * `<Search …/>`: a component, a function view, or a tag chosen at run time, used as a tag. The
 * tag alone says what it is, and the call it returns takes the props: `tag(context, Search)({…})`.
 */
export declare function tag<X extends Context<any>, const T>(
  context: X,
  tag: T,
): Tagged<T, MessageOf<X>>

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
  // The rest of the namespace is the runtime's, so that code which names it reads the same types.
  type ElementType = RuntimeJSX.ElementType
  /** A component takes its own props, and an on… handler for each event it reports. */
  type LibraryManagedAttributes<C, P> = C extends AnyComponent
    ? ComponentProps<C, ActionMessage, Element, Child>
    : P
  interface ElementChildrenAttribute extends RuntimeJSX.ElementChildrenAttribute {}
  interface IntrinsicAttributes extends RuntimeJSX.IntrinsicAttributes {}
}
