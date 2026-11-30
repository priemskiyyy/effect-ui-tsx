import type { Component, Mount, Renderer, View } from "@effect/ui"
import type { Html } from "@effect/ui/html"

declare const actionBrand: unique symbol
/** A message produced by a feature's own action constructors. The brand exists only in the types. */
export interface ActionMessage {
  readonly _tag: string
  readonly [actionBrand]: true
}

export type Host = Html.H<ActionMessage>
export type Tag = keyof Html.Tags<ActionMessage>
type EventsOf<K extends Tag> = K extends Html.ContainerTag | Html.VoidTag
  ? Html.EventsOf<K>
  : Html.SvgEvents
type EventName<K extends Tag = Tag> = K extends Tag ? keyof EventsOf<K> & string : never
type Listener<Payload> =
  | View.Handler<ActionMessage, Payload>
  | readonly [View.Handler<ActionMessage, Payload>, View.EventOptions]

// Any attribute name that does not start with "on". Those are events, which are checked by name, so
// that onClik or React's onKeyDown is an error instead of a listener that never fires.
type Letter =
  | "a"
  | "b"
  | "c"
  | "d"
  | "e"
  | "f"
  | "g"
  | "h"
  | "i"
  | "j"
  | "k"
  | "l"
  | "m"
  | "n"
  | "o"
  | "p"
  | "q"
  | "r"
  | "s"
  | "t"
  | "u"
  | "v"
  | "w"
  | "x"
  | "y"
  | "z"
type AttributeName = `${Exclude<Letter, "o">}${string}` | `o${Exclude<Letter, "n">}${string}`

// Presentation attributes that React spells in camelCase. SVG itself spells them with hyphens.
type ReactSvgName =
  | "strokeWidth"
  | "strokeLinecap"
  | "strokeLinejoin"
  | "strokeDasharray"
  | "strokeDashoffset"
  | "strokeOpacity"
  | "fillOpacity"
  | "fillRule"
  | "clipRule"
  | "clipPath"
  | "fontSize"
  | "fontFamily"
  | "fontWeight"
  | "textAnchor"
  | "dominantBaseline"
  | "stopColor"
  | "stopOpacity"
type Hyphenated<Name extends string> = Name extends `${infer Head}${infer Tail}`
  ? `${Head extends Lowercase<Head> ? Head : `-${Lowercase<Head>}`}${Hyphenated<Tail>}`
  : Name
type SvgHints = { [Name in ReactSvgName]?: `Write ${Hyphenated<Name>} instead of ${Name}` }

// The properties Effect UI sets through a dedicated builder method on particular elements.
type ElementState<K extends Tag> = (K extends "input" | "textarea" | "select"
  ? {
      /** The field's value, set on every render. Pair it with `onInput`, or typing is undone. */
      value?: string | undefined
    }
  : {}) &
  (K extends "input"
    ? {
        checked?: boolean | undefined
        /** The value the field starts with. After that the field keeps what the user types. */
        defaultValue?: string | undefined
        /** Whether the box starts checked. After that it keeps what the user chooses. */
        defaultChecked?: boolean | undefined
      }
    : {}) &
  (K extends "option" ? { selected?: boolean | undefined } : {}) &
  (K extends "details" | "dialog" ? { open?: boolean | undefined } : {}) &
  (K extends "dialog" ? { modal?: boolean | undefined } : {})

type Arguments<K extends Tag, Method extends string> = Host[K] extends {
  [M in Method]: (...args: infer A) => unknown
}
  ? A
  : never
// The DOM node an element is drawn as, which a mount or a ref receives.
type NodeOf<K extends Tag> = Arguments<K, "ref">[0] extends Renderer.Ref<infer Node> ? Node : never
// What Effect UI sets through a builder method that takes more than text.
type BuilderProps<K extends Tag> = {
  /**
   * Applies a part of a headless component to the element, which gives the element the
   * attributes and handlers the part holds. A list applies several.
   */
  apply?: ((builder: Host[K]) => unknown) | ReadonlyArray<(builder: Host[K]) => unknown> | undefined
  /** A handle on the element's node, made with `Renderer.ref`. */
  ref?: Arguments<K, "ref">[0] | undefined
  /**
   * Work that needs the element's node, such as drawing a chart or moving focus: a mount made with
   * `Mount.make` and issued with its args. Map its result to an action with `Mount.map`, or end
   * its body with `Component.noop`. An element takes one mount.
   */
  onMount?: Mount.Issued<ActionMessage | Component.Noop, never, NodeOf<K>, never> | undefined
  /** The data a drag of this element carries, or `[data, options]`. */
  draggable?: Arguments<K, "draggable">[0] | Arguments<K, "draggable"> | undefined
  /** Makes the element accept drops of the listed kinds. Handle them with `onDrop`. */
  dropTarget?: Arguments<K, "dropTarget">[0] | undefined
}

// Each event a child component reports becomes an on… prop, named like a DOM event.
type EventHandlers<Events> = {
  [
    E in Events as E extends { readonly _tag: infer Name extends string }
      ? `on${Capitalize<Name>}`
      : never
  ]?: (event: E) => ActionMessage
}
type Failure = Parameters<NonNullable<View.Child.Options<unknown, never, never>["onFailure"]>>[0]
// What Effect UI takes for any child, next to its props and events.
type ChildOptions = {
  /**
   * Shown in the child's place if it fails, until its key changes. Without it, the child is blank.
   * Effect UI shows one node here, so return one element or text.
   */
  fallback?: (failure: Failure) => JSX.Element | string
  /** Tells this view's feature that the child failed. */
  onFailure?: (failure: Failure) => ActionMessage | undefined
  /**
   * Keeps the child's state, commands and typed input while this view does not show it, such as
   * a tab that is not selected. Without it, a child that leaves the view starts over.
   */
  keepAlive?: boolean
}
type SlotContent<Slot extends string> = ([Slot] extends [never]
  ? {}
  : {
      /** Content for the slots the child declares. It belongs to this view, not to the child. */
      slots?: { [Name in Slot]?: JSX.Child }
    }) &
  // A slot named children is filled by the tag's own children.
  ("children" extends Slot ? { children?: JSX.Child } : {})
// A component is only a tag once nothing is left for its parent to provide.
type Provided<Requirements, Props> = [Requirements] extends [never]
  ? Props
  : { "Provide this component's Layers with Component.provide before using it as a tag": never }

type ChildProps<C> =
  // A headless component has no markup of its own. Its tag takes a view that draws its parts.
  C extends Component.Headless<
    infer Props,
    infer Events,
    infer Parts,
    infer Requirements,
    infer _Receives,
    infer _Shares,
    infer _SharedValue,
    infer _Reports,
    infer _Keys
  >
    ? Provided<
        Requirements,
        Props &
          EventHandlers<Events> &
          ChildOptions & {
            /** Draws the component from its parts. Apply a part to an element with `apply`. */
            view: (parts: Parts) => JSX.Child
          }
      >
    : // A component loaded from a chunk of its own, made with `Component.lazy`.
      C extends Component.Lazy<infer Props, infer Events, infer Requirements, infer Slot>
      ? Provided<Requirements, Props & EventHandlers<Events> & ChildOptions & SlotContent<Slot>>
      : C extends Component.Component<
            infer _Name,
            infer Props,
            infer _Model,
            infer _Message,
            infer Events,
            infer Requirements,
            infer _Elements,
            infer _Queries,
            infer Slot
          >
        ? Provided<Requirements, Props & EventHandlers<Events> & ChildOptions & SlotContent<Slot>>
        : never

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
  type ElementType =
    | Tag
    | `${string}-${string}`
    | ((props: any) => Child)
    | Component.Any
    | Component.Headless.Any
    | Component.Lazy.Any
  /** A component takes its own props, and an on… handler for each event it reports. */
  type LibraryManagedAttributes<C, P> = C extends
    | Component.Any
    | Component.Headless.Any
    | Component.Lazy.Any
    ? ChildProps<C>
    : P
  interface ElementChildrenAttribute {
    children: unknown
  }
  interface IntrinsicAttributes {
    key?: string | number
  }
  interface Attributes extends SvgHints {
    class?: Html.ClassToken | ReadonlyArray<Html.ClassToken> | undefined
    style?: Html.Style | string | undefined
    disabled?: boolean | undefined
    popover?: readonly [mode: Html.PopoverMode, open: boolean] | undefined
    /** Effect UI uses HTML's own attribute names. */
    className?: "Write class instead of className"
    htmlFor?: "Write for instead of htmlFor"
    /** DOM properties, each set with the builder's `prop(name, value)`. */
    properties?: Readonly<Record<string, unknown>> | undefined
    /** Attributes passed to the builder as written. */
    attrs?: Readonly<Record<string, string | undefined>> | undefined
    // ponytail: attribute names are open, as in Effect UI's attr(name, value). Derive per-tag names
    // from the DOM lib if misspelled attributes become a problem.
    [attribute: AttributeName]: unknown
  }
  // An event another element emits is rejected here, and so is a name Effect UI does not know.
  type Events<K extends Tag> = {
    [E in EventName as `on${Capitalize<E>}`]?: E extends keyof EventsOf<K>
      ? Listener<EventsOf<K>[E]> | undefined
      : never
  }
  /** The props of each tag in the Effect UI vocabulary. */
  type Elements = {
    [K in Tag]: Attributes &
      ElementState<K> &
      BuilderProps<K> &
      Events<K> & { children?: K extends Html.VoidTag ? never : Child }
  }
  type IntrinsicElements = Elements & {
    // A custom element. Its attributes, properties and events are open: on… listens for the
    // event of that name in lower case, and the handler receives what Effect UI reads from it.
    // Its class and style are plain text, since Effect UI builds it without the HTML helpers.
    [custom: `${string}-${string}`]: {
      id?: string
      class?: string
      style?: string
      properties?: Readonly<Record<string, unknown>>
      attrs?: Readonly<Record<string, string | undefined>>
      children?: Child
      [attribute: AttributeName]: unknown
      [event: `on${string}`]: Listener<any> | undefined
    }
  }
}
