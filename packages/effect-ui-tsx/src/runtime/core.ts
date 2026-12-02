import { Component } from "@effect/ui"

// The JSX engine every element set shares: HTML on the web, native views on a phone. An element set
// says how a tag finds its builder on `h`, and what each prop does to it. The rest, children,
// keys, fragments, function views and components as tags, works the same for all of them.

export const Fragment = Symbol("effect-ui-tsx.fragment")

/**
 * A builder of any tag. Each tag has its own builder type, which the element set's JSX types check
 * props against, so the engine calls methods by name.
 */
export interface Builder {
  [method: string]: (...args: unknown[]) => Builder
}
/** A container tag starts as a shorthand: its builder, callable to add children. */
export type Shorthand = Builder & ((...children: unknown[]) => Builder)
/** The view helper, `h`, as the engine reads it. An element set finds its tags on it by name. */
export interface Host {
  readonly text: (...children: ReadonlyArray<never>) => unknown
}
/** A child as the engine reads it. Each element set's JSX types say which children a tag takes. */
export type Child = unknown
export type Props = Record<string, unknown> & { children?: Child }
/**
 * An element as the engine builds it: a view awaiting its host. TypeScript cannot follow the
 * builder calls, so what it returns is unknown here. Each element set's `jsx` asserts that it is a
 * JSX.Element, which needs no service from its parent. The assertion holds because the props types
 * already check each way in where the view writes it: a tag or a function child that still needs a
 * service is a type error, and a declared component adds what it needs to the feature. `satisfies`
 * cannot replace the assertion: the engine only sees "any component", so TypeScript cannot prove it.
 */
export type Built = (host: Host, key?: string) => unknown

/** How an element set turns a tag and its props into builder calls. */
export interface ElementSet {
  /** The builder a tag starts from. */
  readonly builder: (host: Host, tag: string) => Builder | Shorthand
  /** What one prop does to an element: a method call, a listener, a property or an attribute. */
  readonly prop: (
    element: Builder,
    tag: string,
    name: string,
    value: NonNullable<unknown>,
  ) => Builder
}

type AnyComponent = Component.Any | Component.Headless.Any | Component.Lazy.Any
type AnyTag = string | typeof Fragment | ((props: Props) => Child) | AnyComponent

export function renderChild(child: Child, host: Host): unknown {
  if (Array.isArray(child)) {
    return child.flatMap((entry: Child) => renderChild(entry, host))
  }
  // A function child receives the host. What it returns may be a node or more JSX.
  if (typeof child === "function") {
    return renderChild((child as Built)(host), host)
  }
  if (typeof child === "number") {
    return String(child)
  }
  if (child === true) {
    return undefined
  }
  return child
}

// Applies a headless component's parts to an element, which gives it the attributes and handlers
// they hold. A list applies several.
function applyParts(element: Builder, parts: NonNullable<unknown>): Builder {
  let applied = element
  for (const part of Array.isArray(parts) ? parts : [parts]) {
    applied = (part as (builder: Builder) => Builder)(applied)
  }
  return applied
}

// Gives an element its key, its props and its children. The builder may be a tag's own, or one a
// helper made, such as a native kit's pressable.
function place(
  set: ElementSet,
  tag: string,
  made: Builder | Shorthand,
  props: Props,
  host: Host,
  key: string | number | undefined,
): unknown {
  let element = made
  if (key !== undefined) {
    element = element.key(String(key))
  }
  for (const [name, value] of Object.entries(props)) {
    if (name === "children" || value === undefined || value === null) {
      continue
    }
    element = name === "apply" ? applyParts(element, value) : set.prop(element, tag, name, value)
  }
  if (props.children === undefined) {
    // A shorthand that no prop has called a method on is not a view yet. Called with no
    // children, it is an empty element.
    return typeof element === "function" ? element() : element
  }
  return element.children(renderChild(props.children, host))
}

function intrinsic(
  set: ElementSet,
  tag: string,
  props: Props,
  key: string | number | undefined,
): Built {
  // The key a list gives a function view identifies the row, so it wins over the view's own.
  return (host, inherited) => place(set, tag, set.builder(host, tag), props, host, inherited ?? key)
}

// What a tag passes to Effect UI as an option of the child instead of as one of its props.
const childOptions = new Set(["children", "fallback", "onFailure", "slots", "view", "keepAlive"])

const handlerName = (event: string) => "on" + event[0]!.toUpperCase() + event.slice(1)

// An Effect UI component as a tag: on… props are its events and the rest are its props.
function child(component: AnyComponent, props: Props, key: string | number | undefined): Built {
  const { children, fallback, onFailure, view, keepAlive } = props as Props & {
    fallback?: (failure: unknown) => Child
    view?: (parts: unknown) => Child
  }
  // The tag's own children fill the slot named children.
  const named = props.slots as Record<string, Child> | undefined
  const slots = children === undefined ? named : { ...named, children }
  const passed = Object.fromEntries(
    Object.entries(props).filter(([name]) => !childOptions.has(name) && !/^on[A-Z]/.test(name)),
  )
  // Every event the child reports comes here. One the tag has no handler for is ignored.
  const onEmit = (event: { _tag: string }) =>
    (props[handlerName(event._tag)] as ((event: unknown) => unknown) | undefined)?.(event)
  const embed = component as unknown as (host: object, options: object) => unknown
  return (host, inherited) => {
    const ownKey = inherited ?? key
    // The fallback, the slots and a headless view are this view's own markup, so they render
    // against its host.
    const options = {
      props: passed,
      onEmit,
      onFailure,
      fallback: fallback && ((failure: unknown) => renderChild(fallback(failure), host)),
      slots:
        slots &&
        Object.fromEntries(
          Object.entries(slots).map(([name, content]) => [name, renderChild(content, host)]),
        ),
      ...(view && { view: (parts: unknown) => renderChild(view(parts), host) }),
      ...(ownKey !== undefined && { key: String(ownKey) }),
    }
    // A kept child is written through the helper Effect UI passes to keepAlive.
    return keepAlive
      ? (host as unknown as { keepAlive: (write: (kept: object) => unknown) => unknown }).keepAlive(
          (kept) => embed(kept, options),
        )
      : embed(host, options)
  }
}

/** The JSX functions of one element set. */
export function engine(set: ElementSet) {
  function element(tag: AnyTag, props: Props, key: string | number | undefined): Built {
    if (tag === Fragment) {
      return (host) => renderChild(props.children, host)
    }
    if (Component.isComponent(tag) || Component.isHeadless(tag) || Component.isLazy(tag)) {
      return child(tag, props, key)
    }
    if (typeof tag !== "function") {
      return intrinsic(set, tag, props, key)
    }
    return (host, inherited) => {
      const result = tag(props)
      // A keyed function view hands its key to the element it returns. It may also return text or nothing.
      return typeof result === "function"
        ? (result as Built)(host, key === undefined ? inherited : String(key))
        : renderChild(result, host)
    }
  }

  return {
    element,
    /**
     * Gives a builder something else made the key, props and children a tag would get. `tag` names
     * what the builder draws, for the element set's props.
     */
    place: (tag: string, made: Builder | Shorthand, props: Props, host: Host, key?: string) =>
      place(set, tag, made, props, host, key),
    /**
     * What compilers emit for `<li {...props} key={id} />`, where a key follows a spread. Write the
     * key first to get the faster `jsx` call.
     */
    createElement(
      tag: AnyTag,
      { key, ...props }: Props & { key?: string | number },
      ...children: Child[]
    ): Built {
      // Children written between the tags replace any that came in the spread. Without them the
      // spread's own children stay.
      const written = children.length > 1 ? children : children[0]
      return element(tag, written === undefined ? props : { ...props, children: written }, key)
    },
    /** Runs a view against an Effect UI host and returns its single root node. */
    render(view: Built, host: Host): unknown {
      const root = view(host)
      if (typeof root === "string") {
        return (host.text as (text: string) => unknown)(root)
      }
      if (!root || Array.isArray(root)) {
        throw new TypeError("An Effect UI view requires one root node")
      }
      return root
    },
  }
}
