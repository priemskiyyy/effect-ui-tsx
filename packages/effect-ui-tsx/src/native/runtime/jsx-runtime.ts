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
import { native } from "src/native/runtime/engine"
import { Fragment, type Host as AnyHost, type Props } from "src/runtime/core"
import type { JSX, Tag } from "src/native/runtime/jsx"

export type { ActionMessage } from "src/runtime/jsx"
export type { JSX } from "src/native/runtime/jsx"
export { Fragment }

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
