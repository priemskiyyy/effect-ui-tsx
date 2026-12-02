import type { View } from "@effect/ui"
import type * as Native from "@effect/ui-native/Native"
import type {
  ComponentTag,
  Content,
  Context,
  Keyed,
  MessageOf,
  Node,
  Passed,
  RequirementsOf,
  Built,
  ViewContent,
  Written,
} from "src/checked/core"
import type { JSX as RuntimeJSX } from "src/native/runtime/jsx"
import type { ElementProps, Tag } from "src/native/runtime/vocabulary"
import type { ActionMessage } from "src/runtime/jsx"
import type { AnyComponent, ComponentProps } from "src/runtime/vocabulary"

// What effect-ui-tsx-check checks a native view against: the shared core, the tags of Effect UI's
// native element set, and the kit's tags, whose handlers return the feature's own message. Each
// exists only as a type.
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
  // What a `view` or a `scroll` holds: views, never bare text, which goes in a `text`.
  type ViewContent,
  type ViewContents,
} from "src/checked/core"

// What each tag holds: a text holds text, an input nothing, and the rest views.
type Holds<K extends Tag> = K extends "input"
  ? readonly []
  : K extends "text"
    ? unknown
    : ReadonlyArray<ViewContent>

/** `<view …>…</view>`: a tag of the native element set. */
export declare function el<
  X extends Context<any>,
  K extends Tag,
  const C extends ReadonlyArray<Content>,
>(
  context: X,
  tag: K,
  props: ElementProps<K, MessageOf<X>> & Keyed & { children?: Passed },
  ...children: C & Holds<K>
): Node<RequirementsOf<C[number]>>

declare const kit: unique symbol
/**
 * A kit element's props for any message: `props` reads `Msg`, which the checker sets to the
 * message of the feature the tag is used in, so its handlers are checked against that feature.
 */
export interface KitProps {
  readonly Msg: unknown
  readonly props: unknown
}
/**
 * A kit element used as a tag, such as `<Pressable>`. Called as a function, as code that reads its
 * props type does, it takes them for any feature's message, as at run time.
 */
export interface KitTag<F extends KitProps> {
  (props: KitPropsFor<F, ActionMessage>): Node<never>
  readonly [kit]: F
}
/** The props of a kit tag whose handlers return `Msg`. */
export type KitPropsFor<F extends KitProps, Msg> = (F & { readonly Msg: Msg })["props"]

/**
 * A tag as the checker calls it with its props:
 *
 * - a tag of the element set chosen at run time takes its element's props
 * - a kit tag takes its props for the feature's message, and its children count as a view's do
 * - a component takes its props, and what it requires counts where requirements are inferred
 * - a function view is itself, so a generic one infers its type parameters from its props
 */
export type Tagged<T, Msg> = T extends Tag
  ? <const Children extends Content = never>(
      props: ElementProps<T, Msg> & { children?: Children },
    ) => Node<RequirementsOf<Children>>
  : T extends KitTag<infer F>
    ? <const Children extends Content = never>(
        props: KitPropsFor<F, Msg> & { children?: Children },
      ) => Node<RequirementsOf<Children>>
    : T extends AnyComponent
      ? ComponentTag<T, Msg>
      : T extends (...props: infer Parameters) => infer Returned
        ? Parameters extends []
          ? (props: {}) => Returned
          : T
        : never

/** `<Search …/>`: a component, a kit tag or a function view, used as a tag. */
export declare function tag<X extends Context<any>, const T>(
  context: X,
  tag: T,
): Tagged<T, MessageOf<X>>

/** `{(host) => …}`: a child written with Effect UI's native builders. What it builds counts. */
export declare function build<
  X extends Context<any>,
  B extends View.Input<MessageOf<X>, unknown> | Content,
>(context: X, write: (host: Native.H<MessageOf<X>>) => B): Built<Written<B>>

// Code that calls the runtime directly, instead of through JSX, keeps its own types.
export { Fragment, createElement, jsx, jsxs } from "src/native/runtime/jsx-runtime"

/** Runs a view against a host: a checked element that needs nothing, or one the runtime built. */
export declare function render<M>(
  element: Node<never> | RuntimeJSX.Element,
  host: Native.H<M>,
): View.Content<M>

export declare namespace JSX {
  /** An element. Annotated this way, it needs no service: a component in it is provided first. */
  type Element = Node<never>
  /** A child. Annotated this way, it needs no service. */
  type Child = Content<never>
  /** What a view or a scroll holds. Annotated this way, it needs no service. */
  type ViewChild = ViewContent<never>
  type Elements = {
    [K in Tag]: ElementProps<K, ActionMessage> & {
      children?: K extends "text" ? Child : K extends "input" ? never : ViewChild
    }
  }
  interface IntrinsicElements extends Elements {}
  // The rest of the namespace is the runtime's, so that code which names it reads the same types.
  type ElementType = RuntimeJSX.ElementType
  /** A component takes its own props, and an on… handler for each event it reports. */
  type LibraryManagedAttributes<C, P> = C extends AnyComponent
    ? ComponentProps<C, ActionMessage, Element, Child>
    : P
  interface ElementChildrenAttribute extends RuntimeJSX.ElementChildrenAttribute {}
  interface IntrinsicAttributes extends RuntimeJSX.IntrinsicAttributes {}
}
