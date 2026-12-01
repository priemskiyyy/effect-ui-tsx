import type { View } from "@effect/ui"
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

declare const actionBrand: unique symbol
/** A message produced by a feature's own action constructors. The brand exists only in the types. */
export interface ActionMessage {
  readonly _tag: string
  readonly [actionBrand]: true
}

export type Host = Html.H<ActionMessage>
export type { Tag }

export declare namespace JSX {
  /**
   * A view awaiting its host. Write one by hand to reach the Effect UI builder directly. What it
   * returns needs nothing from its parent: a component it embeds is provided first, as for a tag.
   */
  interface Element {
    (host: Host, key?: string): Child | View.Input<ActionMessage, never>
  }
  type Child =
    | Element
    // The place a feature's view puts one of its slots.
    | View.Outlet
    | string
    | number
    | boolean
    | null
    | undefined
    | ReadonlyArray<Child>
  /**
   * A tag, a function view or an Effect UI component. A function view returns anything a child
   * can be, or nothing.
   */
  type ElementType = Tag | `${string}-${string}` | ((props: any) => Child) | AnyComponent
  /** A component takes its own props, and an on… handler for each event it reports. */
  type LibraryManagedAttributes<C, P> = C extends AnyComponent
    ? ComponentProps<C, ActionMessage, Element, Child>
    : P
  interface ElementChildrenAttribute {
    children: unknown
  }
  interface IntrinsicAttributes {
    key?: string | number
  }
  interface Attributes extends TagAttributes {}
  // An event another element emits is rejected here, and so is a name Effect UI does not know.
  type Events<K extends Tag> = TagEvents<K, ActionMessage>
  /** The props of each tag in the Effect UI vocabulary. */
  type Elements = {
    [K in Tag]: ElementProps<K, ActionMessage> & {
      children?: K extends Html.VoidTag ? never : Child
    }
  }
  type IntrinsicElements = Elements & {
    // A custom element, whose attributes, properties and events are open.
    [custom: `${string}-${string}`]: CustomElementProps<ActionMessage> & { children?: Child }
  }
}
