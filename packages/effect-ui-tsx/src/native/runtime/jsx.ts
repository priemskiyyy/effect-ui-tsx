import type { View } from "@effect/ui"
import type * as Native from "@effect/ui-native/Native"
import type { ElementProps, Tag } from "src/native/runtime/vocabulary"
import type { ActionMessage } from "src/runtime/jsx"
import type { AnyComponent, ComponentProps } from "src/runtime/vocabulary"

export type Host = Native.H<ActionMessage>
export type { Tag }

export declare namespace JSX {
  /**
   * A view awaiting its host. Write one by hand to reach Effect UI's native builders directly. What
   * it returns needs nothing from its parent: a component it embeds is provided first, as for a tag.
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
   * What a view or a scroll holds: views, never bare text. Text goes in a `text`, as on the
   * phone, where only a text view can draw it.
   */
  type ViewChild = Element | View.Outlet | boolean | null | undefined | ReadonlyArray<ViewChild>
  /**
   * A tag, a function view or an Effect UI component. A function view returns anything a child
   * can be, or nothing.
   */
  type ElementType = Tag | ((props: any) => Child) | AnyComponent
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
  /** The props of each native tag. */
  type Elements = {
    [K in Tag]: ElementProps<K, ActionMessage> & {
      children?: K extends "text" ? Child : K extends "input" ? never : ViewChild
    }
  }
  interface IntrinsicElements extends Elements {}
}
