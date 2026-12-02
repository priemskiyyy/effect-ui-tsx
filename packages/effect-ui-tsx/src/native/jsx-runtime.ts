/**
 * JSX for Effect UI's native element set, `@effect/ui-native`: each tag is one of its builders,
 * `h.view`, `h.text`, `h.scroll` or `h.input`, and each prop one of the builder's calls.
 *
 *   <view style={{ padding: 16 }}>
 *     <text style={{ fontSize: 28 }}>{state.count}</text>
 *     <view testID="plus" onPress={action.pressedPlus()}>
 *       <text>Plus</text>
 *     </view>
 *   </view>
 *
 * Point the compiler at it with `"jsxImportSource": "effect-ui-tsx/native"`.
 */
import type { Component, View } from "@effect/ui"
import type * as Native from "@effect/ui-native/Native"
import {
  engine,
  Fragment,
  type Builder,
  type Host as AnyHost,
  type Props,
  type Shorthand,
} from "src/runtime/core"
import type { JSX, Tag } from "src/native/jsx"

export type { ActionMessage } from "src/runtime/jsx"
export type { JSX } from "src/native/jsx"
export { Fragment }

// Props that call the builder method of the same name: the scroll's own settings, and an input's
// text and placeholder. The types give each only to the tag whose builder has it.
const methods = new Set([
  "ref",
  "onMount",
  "horizontal",
  "contentContainerStyle",
  "scrollEventThrottle",
  "keyboardShouldPersistTaps",
  "value",
  "placeholder",
])

// What one prop does to an element: a style, a builder call, a listener or a native prop.
function prop(element: Builder, _tag: string, name: string, value: NonNullable<unknown>): Builder {
  if (name === "style") {
    // A list merges its styles in order, as style calls do, and skips one that is false.
    let styled = element
    for (const style of Array.isArray(value) ? value : [value]) {
      styled = style ? styled.style(style) : styled
    }
    return styled
  }
  if (methods.has(name)) {
    return element[name](value)
  }
  // onPress listens for press, onPointerDown for pointerDown: the event's name as Effect UI spells it.
  if (/^on[A-Z]/.test(name)) {
    const [handler, options] = Array.isArray(value) ? value : [value]
    return element.on(name[2]!.toLowerCase() + name.slice(3), handler, options)
  }
  return element.prop(name, value)
}

const native = engine({
  builder: (host, tag) => (host as unknown as Record<string, Builder | Shorthand>)[tag]!,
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
  return native.element(tag, props, key) as JSX.Element
}

/**
 * What compilers emit for `<view {...props} key={id} />`, where a key follows a spread. Write the
 * key first to get the faster `jsx` call.
 */
export function createElement(
  tag: AnyTag,
  props: Props & { key?: string | number },
  ...children: JSX.Child[]
): JSX.Element {
  // Asserted, not checked. See Built in the engine for why it holds.
  return native.createElement(tag, props, ...children) as JSX.Element
}

export { jsx as jsxs }

/** Runs a view against Effect UI's native host and returns its single root node. */
export function render<M>(element: JSX.Element, host: Native.H<M>): View.Content<M> {
  // JSX has one element type, so the feature's message type is restored here.
  return native.render(element as never, host as unknown as AnyHost) as View.Content<M>
}
