import * as Kit from "@effect/ui-native/kit"
import type * as Native from "@effect/ui-native/Native"
import type { Entry } from "@effect/ui/RouterStack"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"
import { native } from "src/native/runtime/engine"
import type { JSX } from "src/native/runtime/jsx"
import type { Host } from "src/runtime/core"
import type { Listener } from "src/runtime/vocabulary"

/** A view inset from the notch, the home indicator and the status bar. */
export const SafeArea: (props: JSX.Elements["view"]) => JSX.Element = kitTag(Kit.SafeArea, {
  tag: "view",
})

/** What a `Modal` takes beside a view's props: the kit's options. Its children are its content. */
export type ModalOwn<Msg> = Kit.ModalOptions<Msg>

/**
 * Content in a native modal over the screen, shown while the tag is rendered. `onRequestClose`
 * is the message Android's Back, or a sheet swiped away, sends: render the tag no more then.
 */
export const Modal: (props: TagProps<"view", ModalOwn<Message>>) => JSX.Element = kitTag(
  Kit.Modal,
  {
    tag: "view",
    options: [
      "onRequestClose",
      "animationType",
      "transparent",
      "presentationStyle",
      "supportedOrientations",
      "allowSwipeDismissal",
      "hardwareAccelerated",
      "statusBarTranslucent",
      "navigationBarTranslucent",
    ],
  },
)

/**
 * The screens a router has opened, the last one on top. `screen` draws an entry, and `transition`
 * says how screens come and go, such as `StackTransition.slide()`.
 */
export function Stack<A>(
  props: TagProps<
    "view",
    {
      readonly entries: ReadonlyArray<Entry<A>>
      readonly screen: (entry: Entry<A>) => JSX.Element
      readonly transition?: Kit.StackTransition.StackTransition<any> | undefined
    }
  >,
): JSX.Element {
  return kitTag<typeof props>(
    Kit.Stack,
    { tag: "view", options: ["entries", "screen", "transition"] },
    (options) => {
      const screen = options["screen"] as (entry: Entry<A>) => JSX.Element
      // Each screen is drawn on the host the stack gives it.
      options["screen"] = (s: Native.H<never>, entry: Entry<A>) =>
        native.render(screen(entry) as never, s as unknown as Host)
    },
  )(props)
}

/** What a `VirtualView` takes beside a view's props, `onModeChange` returning `Msg`. */
export interface VirtualViewOwn<Msg> {
  readonly hidden?: Kit.VirtualViewSize | undefined
  readonly onModeChange?: Listener<Kit.VirtualViewModeChange, Msg> | undefined
}

/**
 * Content drawn only while it is near the screen. `hidden` is the size it keeps while it is not,
 * and `onModeChange` reports when it changes.
 */
export const VirtualView: (props: TagProps<"view", VirtualViewOwn<Message>>) => JSX.Element = (
  props,
) => {
  const { children, ...rest } = props
  return kitTag<typeof rest>(
    Kit.VirtualView,
    { tag: "view", options: ["hidden"] },
    (options, h) => {
      // The kit draws the content when it comes near, on this element's host.
      options["children"] = () => native.render(children as never, h)
    },
  )(rest)
}
