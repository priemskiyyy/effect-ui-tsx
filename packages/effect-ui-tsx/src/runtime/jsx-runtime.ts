import { Component, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { Host, JSX, Tag } from "src/runtime/jsx"

export type { ActionMessage, JSX } from "src/runtime/jsx"

export const Fragment = Symbol("effect-ui-tsx.fragment")

// Each tag has its own builder type. Props are checked against JSX.IntrinsicElements instead.
interface Builder {
  [method: string]: (...args: unknown[]) => Builder
}
// A container tag starts as a shorthand: its builder, callable to add children.
type Shorthand = Builder & ((...children: unknown[]) => Builder)
type Props = Record<string, unknown> & { children?: JSX.Child }
// An element as the runtime builds it. TypeScript cannot follow the builder calls, so what it returns
// is unknown here. jsx and createElement assert that it is a JSX.Element, which needs no service
// from its parent. The assertion holds because the props types already check each way in where the
// view writes it: a tag or a function child that still needs a service is a type error, and a
// declared component adds what it needs to the feature. `satisfies` cannot replace the assertion:
// the runtime only sees "any component", so TypeScript cannot prove it.
type Built = (host: Host, key?: string) => unknown

// Props that call the builder method of the same name. An array supplies several arguments.
const methods = new Set([
  "id",
  "ref",
  "onMount",
  "draggable",
  "dropTarget",
  "class",
  "style",
  "disabled",
  "checked",
  "selected",
  "open",
  "modal",
  "popover",
  "attrs",
])
const valueTags = new Set(["input", "textarea", "select"])
// Props that set where a field starts, by the attribute that holds it.
const defaults = new Map([
  ["defaultValue", "value"],
  ["defaultChecked", "checked"],
])

// A boolean attribute is present or absent. ARIA and data attributes spell their booleans out.
function attribute(name: string, value: unknown) {
  if (typeof value !== "boolean" || /^(aria|data)-/.test(name)) {
    return String(value)
  }
  return value ? "" : undefined
}

function renderChild(child: JSX.Child, host: Host): unknown {
  if (Array.isArray(child)) {
    return child.flatMap((entry: JSX.Child) => renderChild(entry, host))
  }
  // A function child receives the host. What it returns may be a node or more JSX.
  if (typeof child === "function") {
    return renderChild(child(host) as JSX.Child, host)
  }
  if (typeof child === "number") {
    return String(child)
  }
  if (child === true) {
    return undefined
  }
  return child
}

function intrinsic(tag: Tag, props: Props, key: string | number | undefined): Built {
  return (host, inherited) => {
    // A name with a hyphen is a custom element, which the host builds by name.
    let element = (tag.includes("-") ? host.el(tag) : host[tag]) as unknown as Builder | Shorthand
    // The key a list gives a function view identifies the row, so it wins over the view's own.
    const ownKey = inherited ?? key
    if (ownKey !== undefined) {
      element = element.key(String(ownKey))
    }
    for (const [name, value] of Object.entries(props)) {
      if (name === "children" || value === undefined || value === null) {
        continue
      }
      element = applyProp(element, tag, name, value)
    }
    if (props.children === undefined) {
      // A shorthand that no prop has called a method on is not a view yet. Called with no
      // children, it is an empty element.
      return typeof element === "function" ? element() : element
    }
    return element.children(renderChild(props.children, host))
  }
}

// What one prop does to an element: a method call, a listener, a property or an attribute.
function applyProp(element: Builder, tag: Tag, name: string, value: NonNullable<unknown>): Builder {
  const args = Array.isArray(value) ? value : [value]
  if (name === "apply") {
    let applied = element
    for (const part of args) {
      applied = part(applied)
    }
    return applied
  }
  if (name === "properties") {
    let applied = element
    for (const [property, set] of Object.entries(value)) {
      applied = applied.prop(property, set)
    }
    return applied
  }
  if (
    methods.has(name) &&
    typeof element[name] === "function" &&
    !(name === "style" && typeof value === "string")
  ) {
    return element[name](...args)
  }
  if (name.length > 2 && name.startsWith("on") && typeof value !== "string") {
    const [handler, options] = args
    return element.on(name.slice(2).toLowerCase(), handler, options)
  }
  if (name === "value" && valueTags.has(tag)) {
    return element.value(value)
  }
  const initial = defaults.get(name)
  if (initial !== undefined) {
    // A starting value is the HTML attribute, which the browser reads once.
    return element.attr(initial, attribute(initial, value))
  }
  return element.attr(name, attribute(name, value))
}

type AnyComponent = Component.Any | Component.Headless.Any | Component.Lazy.Any
type AnyTag = Tag | typeof Fragment | ((props: Props) => JSX.Child) | AnyComponent

// What a tag passes to Effect UI as an option of the child instead of as one of its props.
const childOptions = new Set(["children", "fallback", "onFailure", "slots", "view", "keepAlive"])

const handlerName = (event: string) => "on" + event[0]!.toUpperCase() + event.slice(1)

// An Effect UI component as a tag: on… props are its events and the rest are its props.
function child(component: AnyComponent, props: Props, key: string | number | undefined) {
  const { children, fallback, onFailure, view, keepAlive } = props as Props & {
    fallback?: (failure: unknown) => JSX.Child
    view?: (parts: unknown) => JSX.Child
  }
  // The tag's own children fill the slot named children.
  const named = props.slots as Record<string, JSX.Child> | undefined
  const slots = children === undefined ? named : { ...named, children }
  const passed = Object.fromEntries(
    Object.entries(props).filter(([name]) => !childOptions.has(name) && !/^on[A-Z]/.test(name)),
  )
  // Every event the child reports comes here. One the tag has no handler for is ignored.
  const onEmit = (event: { _tag: string }) =>
    (props[handlerName(event._tag)] as ((event: unknown) => unknown) | undefined)?.(event)
  const embed = component as unknown as (host: object, options: object) => unknown
  return (host: Host, inherited?: string) => {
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

function element(tag: AnyTag, props: Props, key: string | number | undefined): Built {
  if (tag === Fragment) {
    return (host) => renderChild(props.children, host)
  }
  if (Component.isComponent(tag) || Component.isHeadless(tag) || Component.isLazy(tag)) {
    return child(tag, props, key)
  }
  if (typeof tag !== "function") {
    return intrinsic(tag, props, key)
  }
  return (host, inherited) => {
    const result = tag(props)
    // A keyed function view hands its key to the element it returns. It may also return text or nothing.
    return typeof result === "function"
      ? result(host, key === undefined ? inherited : String(key))
      : renderChild(result, host)
  }
}

export function jsx<P>(tag: (props: P) => JSX.Child, props: P, key?: string | number): JSX.Element
export function jsx(
  tag: typeof Fragment,
  props: { children?: JSX.Child },
  key?: string | number,
): JSX.Element
export function jsx<K extends Tag>(
  tag: K,
  props: JSX.Elements[K],
  key?: string | number,
): JSX.Element
export function jsx(tag: AnyTag, props: Props, key?: string | number): JSX.Element {
  // Asserted, not checked. See Built for why it holds.
  return element(tag, props, key) as JSX.Element
}

/**
 * What compilers emit for `<li {...props} key={id} />`, where a key follows a spread. Write the key
 * first to get the faster `jsx` call.
 */
export function createElement(
  tag: AnyTag,
  { key, ...props }: Props & { key?: string | number },
  ...children: JSX.Child[]
): JSX.Element {
  // Children written between the tags replace any that came in the spread. Without them the
  // spread's own children stay.
  const written = children.length > 1 ? children : children[0]
  // Asserted, not checked. See Built for why it holds.
  return element(
    tag,
    written === undefined ? props : { ...props, children: written },
    key,
  ) as JSX.Element
}

export { jsx as jsxs }

/** Runs a view against an Effect UI host and returns its single root node. */
export function render<M>(element: JSX.Element, host: Html.H<M>): View.Content<M> {
  // JSX has one element type, so the feature's message type is restored here.
  const root = element(host as unknown as Host)
  if (typeof root === "string") {
    return host.text(root) as View.Content<M>
  }
  if (!root || Array.isArray(root)) {
    throw new TypeError("An Effect UI view requires one root node")
  }
  return root as View.Content<M>
}
