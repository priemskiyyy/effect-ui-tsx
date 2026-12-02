import type { Component, View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import {
  engine,
  Fragment,
  type Builder,
  type Host as AnyHost,
  type Props,
  type Shorthand,
} from "src/runtime/core"
import type { JSX, Tag } from "src/runtime/jsx"

export type { ActionMessage, JSX } from "src/runtime/jsx"
export { Fragment }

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
// A tag that takes a value, set on every render.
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

// What one prop does to an element: a method call, a listener, a property or an attribute.
function prop(element: Builder, tag: string, name: string, value: NonNullable<unknown>): Builder {
  const args = Array.isArray(value) ? value : [value]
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

const html = engine({
  // A name with a hyphen is a custom element, which the host builds by name.
  builder: (host, tag) => {
    const tags = host as unknown as Record<string, Builder | Shorthand> & {
      el: (tag: string) => Builder
    }
    return tag.includes("-") ? tags.el(tag) : tags[tag]!
  },
  prop,
})

type AnyComponent = Component.Any | Component.Headless.Any | Component.Lazy.Any
type AnyTag = Tag | typeof Fragment | ((props: Props) => JSX.Child) | AnyComponent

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
  // Asserted, not checked. See Built in the engine for why it holds.
  return html.element(tag, props, key) as JSX.Element
}

/**
 * What compilers emit for `<li {...props} key={id} />`, where a key follows a spread. Write the key
 * first to get the faster `jsx` call.
 */
export function createElement(
  tag: AnyTag,
  props: Props & { key?: string | number },
  ...children: JSX.Child[]
): JSX.Element {
  // Asserted, not checked. See Built in the engine for why it holds.
  return html.createElement(tag, props, ...children) as JSX.Element
}

export { jsx as jsxs }

/** Runs a view against an Effect UI host and returns its single root node. */
export function render<M>(element: JSX.Element, host: Html.H<M>): View.Content<M> {
  // JSX has one element type, so the feature's message type is restored here.
  return html.render(element as never, host as unknown as AnyHost) as View.Content<M>
}
