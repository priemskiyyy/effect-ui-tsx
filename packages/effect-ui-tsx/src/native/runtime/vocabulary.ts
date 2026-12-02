import type { Component, Mount } from "@effect/ui"
import type * as Native from "@effect/ui-native/Native"
import type { NativeNode } from "@effect/ui-native/NativeHost"
import type { Listener } from "src/runtime/vocabulary"

// The props of each native tag, generic in the message a handler returns. They follow Effect UI's
// native builders: `view`, `scroll`, `text` and `input`, drawn by React Native's Fabric.

/** A tag of Effect UI's native element set. */
export type Tag = Native.TagName

// What each tag's builder takes, by tag.
interface ByTag {
  view: { events: Native.ViewEvents; style: Native.ViewStyle; props: Native.ViewProps }
  scroll: { events: Native.ScrollEvents; style: Native.ViewStyle; props: Native.ViewProps }
  text: { events: Native.TextEvents; style: Native.TextStyle; props: Native.TextProps }
  input: { events: Native.InputEvents; style: Native.TextStyle; props: Native.InputProps }
}

/** The style a tag takes. A list merges its entries in order, and skips one that is false. */
export type Style<K extends Tag> =
  | ByTag[K]["style"]
  | ReadonlyArray<ByTag[K]["style"] | false | null | undefined>

// Each event under its handler's name, with what the tag's event carries.
type EventPayloads<K extends Tag> = {
  [E in keyof ByTag[K]["events"] & string as `on${Capitalize<E>}`]: ByTag[K]["events"][E]
}
// Each tag's on… props, worked out tag by tag. A generic tag then reads its own by index, which
// TypeScript 6 resolves once it has inferred the tag. A mapped type whose keys depend on the tag
// stays open during inference, so TypeScript 6 cannot tell that it has no `apply`, and leaves the
// parameters of an `apply` callback untyped.
type EventsByTag<Msg> = {
  [T in Tag]: { [P in keyof EventPayloads<T>]?: Listener<EventPayloads<T>[P], Msg> | undefined }
}
/** An on… prop for each event of the tag. Another tag's event, or an unknown name, is rejected. */
export type Events<K extends Tag, Msg> = EventsByTag<Msg>[K]

// What Effect UI sets through a builder method rather than as a native prop.
type BuilderProps<K extends Tag, Msg> = {
  /** Tells apart siblings in a list, so each keeps its state as the list changes. */
  key?: string | number | undefined
  style?: Style<K> | undefined
  /**
   * Applies a part of a headless component to the element, which gives the element the props and
   * handlers the part holds. A list applies several.
   */
  apply?:
    | ((builder: Native.H<Msg>[K]) => unknown)
    | ReadonlyArray<(builder: Native.H<Msg>[K]) => unknown>
    | undefined
  /** A handle on the element's native node, made with `Native.ref`. */
  ref?: ReturnType<typeof Native.ref> | undefined
  /**
   * Work that needs the element's native node, such as focusing it: a mount made with `Mount.make`
   * and issued with its args. An element takes one mount.
   */
  onMount?: Mount.Issued<Msg | Component.Noop, never, NativeNode, never> | undefined
}

// What the scroll builder adds.
type ScrollProps = {
  /** Scrolls sideways instead of down, laying the content out in a row. */
  horizontal?: boolean | undefined
  /** Styles the content view, such as its padding or the alignment of the children. */
  contentContainerStyle?: Native.ViewStyle | undefined
  /** Sends at most one scroll event per this many milliseconds. */
  scrollEventThrottle?: number | undefined
  /** What a tap does while the soft keyboard is up, as React Native's prop of the same name. */
  keyboardShouldPersistTaps?: "never" | "handled" | "always" | undefined
}

// What each tag takes besides its native props.
type Own<K extends Tag> = K extends "scroll" ? ScrollProps : {}

/** The props of a tag, without its children: its native props, its builder's and its events. */
export type ElementProps<K extends Tag, Msg> = Omit<ByTag[K]["props"], keyof BuilderProps<K, Msg>> &
  BuilderProps<K, Msg> &
  Own<K> &
  Events<K, Msg>
