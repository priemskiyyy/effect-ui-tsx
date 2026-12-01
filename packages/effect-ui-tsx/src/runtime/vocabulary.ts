import type { Component, Mount, Renderer, View } from "@effect/ui"
import type { Html } from "@effect/ui/html"

// The props of every tag and component, generic in the message a handler returns and in what
// content is. The JSX namespace builds them with any action and its own element. The checker
// builds them again with the message of the feature whose view it is checking.

/** A tag of the Effect UI vocabulary, HTML or SVG. */
export type Tag = keyof Html.Tags<unknown>
type EventsOf<K extends Tag> = K extends Html.ContainerTag | Html.VoidTag
  ? Html.EventsOf<K>
  : Html.SvgEvents
type EventName<K extends Tag = Tag> = K extends Tag ? keyof EventsOf<K> & string : never
/** A handler of an event, or the handler with its options. */
export type Listener<Payload, Msg> =
  | View.Handler<Msg, Payload>
  | readonly [View.Handler<Msg, Payload>, View.EventOptions]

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
/** An attribute name: anything that does not start with "on". */
export type AttributeName = `${Exclude<Letter, "o">}${string}` | `o${Exclude<Letter, "n">}${string}`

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

type Arguments<K extends Tag, Method extends string> = Html.H<unknown>[K] extends {
  [M in Method]: (...args: infer A) => unknown
}
  ? A
  : never
// The DOM node an element is drawn as, which a mount or a ref receives.
type NodeOf<K extends Tag> = Arguments<K, "ref">[0] extends Renderer.Ref<infer Node> ? Node : never
// What Effect UI sets through a builder method that takes more than text.
type BuilderProps<K extends Tag, Msg> = {
  /**
   * Applies a part of a headless component to the element, which gives the element the
   * attributes and handlers the part holds. A list applies several.
   */
  apply?:
    | ((builder: Html.H<Msg>[K]) => unknown)
    | ReadonlyArray<(builder: Html.H<Msg>[K]) => unknown>
    | undefined
  /** A handle on the element's node, made with `Renderer.ref`. */
  ref?: Arguments<K, "ref">[0] | undefined
  /**
   * Work that needs the element's node, such as drawing a chart or moving focus: a mount made with
   * `Mount.make` and issued with its args. Map its result to an action with `Mount.map`, or end
   * its body with `Component.noop`. An element takes one mount.
   */
  onMount?: Mount.Issued<Msg | Component.Noop, never, NodeOf<K>, never> | undefined
  /** The data a drag of this element carries, or `[data, options]`. */
  draggable?: Arguments<K, "draggable">[0] | Arguments<K, "draggable"> | undefined
  /** Makes the element accept drops of the listed kinds. Handle them with `onDrop`. */
  dropTarget?: Arguments<K, "dropTarget">[0] | undefined
}

/** The attributes every tag takes. */
export interface Attributes extends SvgHints {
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
// Each event under its handler's name, with what the tag's event carries, or never for another
// element's. It depends on the tag alone, so TypeScript works the names out once for each tag,
// however many features' messages its handlers are checked against.
type EventPayloads<K extends Tag> = {
  [E in EventName as `on${Capitalize<E>}`]: E extends keyof EventsOf<K> ? EventsOf<K>[E] : never
}
/** An on… prop for each event of the tag. Another element's event, or an unknown name, is rejected. */
export type Events<K extends Tag, Msg> = {
  [P in keyof EventPayloads<K>]?: [EventPayloads<K>[P]] extends [never]
    ? never
    : Listener<EventPayloads<K>[P], Msg> | undefined
}
/** The props of a tag, without its children. */
export type ElementProps<K extends Tag, Msg> = Attributes &
  ElementState<K> &
  BuilderProps<K, Msg> &
  Events<K, Msg>
/**
 * The props of a custom element. Its attributes, properties and events are open: on… listens for
 * the event of that name in lower case, and the handler receives what Effect UI reads from it. Its
 * class and style are plain text, since Effect UI builds it without the HTML helpers.
 */
export interface CustomElementProps<Msg> {
  id?: string
  class?: string
  style?: string
  properties?: Readonly<Record<string, unknown>>
  attrs?: Readonly<Record<string, string | undefined>>
  [attribute: AttributeName]: unknown
  [event: `on${string}`]: Listener<any, Msg> | undefined
}

// Each event a child component reports under an on… name, like a DOM event's. It depends on the
// events alone, so the names are worked out once for each component.
type Reported<Events> = {
  [
    E in Events as E extends { readonly _tag: infer Name extends string }
      ? `on${Capitalize<Name>}`
      : never
  ]: E
}
// Each event a child component reports becomes an on… prop, which returns the parent's message.
type EventHandlers<Events, Msg> = {
  [P in keyof Reported<Events>]?: (event: Reported<Events>[P]) => Msg
}
type Failure = Parameters<NonNullable<View.Child.Options<unknown, never, never>["onFailure"]>>[0]
// What Effect UI takes for any child, next to its props and events.
type ChildOptions<Msg, Shown> = {
  /**
   * Shown in the child's place if it fails, until its key changes. Without it, the child is blank.
   * Effect UI shows one node here, so return one element or text.
   */
  fallback?: (failure: Failure) => Shown | string
  /** Tells this view's feature that the child failed. */
  onFailure?: (failure: Failure) => Msg | undefined
  /**
   * Keeps the child's state, commands and typed input while this view does not show it, such as
   * a tab that is not selected. Without it, a child that leaves the view starts over.
   */
  keepAlive?: boolean
}
type SlotContent<Slot extends string, Content> = ([Slot] extends [never]
  ? {}
  : {
      /** Content for the slots the child declares. It belongs to this view, not to the child. */
      slots?: { [Name in Slot]?: Content }
    }) &
  // A slot named children is filled by the tag's own children.
  ("children" extends Slot ? { children?: Content } : {})

/**
 * Settings a project declares by augmenting this interface:
 *
 * ```ts
 * declare module "effect-ui-tsx" {
 *   interface Register {
 *     requirements: "inferred"
 *   }
 * }
 * ```
 *
 * With `requirements: "inferred"`, a tag takes a component whose Layers are not provided yet, and
 * `effect-ui-tsx-check` adds what it requires to the feature that shows it. TypeScript alone cannot
 * follow requirements through JSX, so declare it only where the project is checked that way.
 */
export interface Register {}
/** Whether the project lets effect-ui-tsx-check infer requirements through views. */
export type InferredRequirements = Register extends { readonly requirements: "inferred" }
  ? true
  : false
// A component is only a tag once nothing is left for its parent to provide, unless the checker
// infers what it requires. The error names what is left: the services the component requires.
type Provided<Requirements, Props> = [Requirements] extends [never]
  ? Props
  : InferredRequirements extends true
    ? Props
    : {
        "Provide this component's Layers with Component.provide before using it as a tag": Requirements
      }

/**
 * The props of a component used as a tag: its own props, an on… handler for each event it reports,
 * and the options Effect UI takes for any child. `Shown` is what a fallback or a headless view
 * returns, and `Content` what fills a slot.
 */
export type ComponentProps<C, Msg, Shown, Content> =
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
          EventHandlers<Events, Msg> &
          ChildOptions<Msg, Shown> & {
            /** Draws the component from its parts. Apply a part to an element with `apply`. */
            view: (parts: Parts) => Content
          }
      >
    : // A component loaded from a chunk of its own, made with `Component.lazy`.
      C extends Component.Lazy<infer Props, infer Events, infer Requirements, infer Slot>
      ? Provided<
          Requirements,
          Props & EventHandlers<Events, Msg> & ChildOptions<Msg, Shown> & SlotContent<Slot, Content>
        >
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
        ? Provided<
            Requirements,
            Props &
              EventHandlers<Events, Msg> &
              ChildOptions<Msg, Shown> &
              SlotContent<Slot, Content>
          >
        : never
/** Any Effect UI component that can be a tag. */
export type AnyComponent = Component.Any | Component.Headless.Any | Component.Lazy.Any
