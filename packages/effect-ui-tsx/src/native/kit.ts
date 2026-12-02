/**
 * The native kit's elements as TSX tags: `<Pressable>`, `<Link>`, `<Image>`, `<Pan>`, `<Switch>`,
 * `<ActivityIndicator>`, `<SafeArea>`, `<Stack>` and `<VirtualView>`.
 *
 *   <Pressable onPress={action.save()} pressedStyle={{ opacity: 0.6 }} style={button}>
 *     <text>Save</text>
 *   </Pressable>
 *
 * A kit element is made by a function of the kit, `Pressable(h, options)`. Its tag takes the
 * options as props, and the kit's own props, such as `pressedStyle`, flat beside them. The rest,
 * such as `style`, `testID` and the children, go to the element the kit made, as on a `view`.
 * The kit's other modules, such as `Animation` and `StackTransition`, are used as they are.
 */
import * as Kit from "@effect/ui-native/kit"
import type * as Native from "@effect/ui-native/Native"
import type { Entry } from "@effect/ui/RouterStack"
import { native } from "src/native/engine"
import type { JSX } from "src/native/jsx"
import type { ActionMessage } from "src/runtime/jsx"
import type { Builder, Host, Props } from "src/runtime/core"
import type { Listener } from "src/runtime/vocabulary"

type Message = ActionMessage
// The props of a native tag, without those a kit element takes for itself.
type TagProps<K extends keyof JSX.Elements, Own> = Omit<JSX.Elements[K], keyof Own> & Own

/** Where a kit element's props go: to the kit's options, to the kit's own props, or to the element. */
interface Routes {
  readonly tag: string
  readonly options?: ReadonlyArray<string>
  readonly props?: ReadonlyArray<string>
}

// A kit element as a tag: a view that, once it has its host, asks the kit for the element and
// gives it the rest of the props, as the tag it draws would get them.
function kitTag<P>(
  // Each tag's props type checks the options, so the router hands them on as they are.
  make: (h: never, options: never) => unknown,
  routes: Routes,
  prepare: (options: Record<string, unknown>, h: Host) => void = () => {},
): (props: P) => JSX.Element {
  return (props) =>
    ((h: Host, key?: string) => {
      const options: Record<string, unknown> = {}
      const own: Record<string, unknown> = {}
      const rest: Props = {}
      for (const [name, value] of Object.entries(props as Props)) {
        if (routes.options?.includes(name)) {
          options[name] = value
          continue
        }
        if (routes.props?.includes(name)) {
          own[name] = value
          continue
        }
        rest[name] = value
      }
      if (routes.props !== undefined) {
        options["props"] = own
      }
      prepare(options, h)
      return native.place(routes.tag, make(h as never, options as never) as Builder, rest, h, key)
    }) as unknown as JSX.Element
}

type PressableOptions = NonNullable<Parameters<typeof Kit.Pressable<Message>>[1]>
type PressableTag = Omit<PressableOptions, "element" | "props"> & Kit.PressableProps
const pressHandlers = [
  "onPress",
  "onPressIn",
  "onPressOut",
  "onLongPress",
  "onHoverIn",
  "onHoverOut",
]
const pressProps = [
  "disabled",
  "hitSlop",
  "pressRetentionOffset",
  "delayLongPress",
  "pressedStyle",
  "android_ripple",
  "android_disableSound",
]

/**
 * A view that reports presses the way a finger expects: `onPress` once the finger lifts inside
 * it, and `pressedStyle` while it is held.
 */
export const Pressable: (props: TagProps<"view", PressableTag>) => JSX.Element = kitTag(
  Kit.Pressable,
  { tag: "view", options: pressHandlers, props: pressProps },
)

/** A pressable that opens `href`: a path the app's routes parse, or a URL. */
export const Link: (
  props: TagProps<"view", PressableTag & { readonly href: string }>,
) => JSX.Element = kitTag(Kit.Link, {
  tag: "view",
  options: [...pressHandlers, "href"],
  props: pressProps,
})

/** An image from `source`: a bundled file, or `{ uri }`. */
export const Image: (
  props: TagProps<"view", Kit.ImageOptions> & { children?: never },
) => JSX.Element = kitTag(Kit.Image, {
  tag: "view",
  options: [
    "source",
    "resizeMode",
    "blurRadius",
    "capInsets",
    "fadeDuration",
    "progressiveRenderingEnabled",
    "resizeMethod",
    "resizeMultiplier",
  ],
})

type PanOptions = Parameters<typeof Kit.Pan<Message>>[1]
type PanTag = Omit<PanOptions, "element" | "props"> & Kit.PanProps

/** A view a finger drags: `onMove` reports how far, and `onEnd` or `onCancel` how it stopped. */
export const Pan: (props: TagProps<"view", PanTag>) => JSX.Element = kitTag(Kit.Pan, {
  tag: "view",
  options: ["onStart", "onMove", "onEnd", "onCancel"],
  props: ["threshold", "axis", "capture", "cancelable", "blockNative"],
})

type SwitchOptions = Parameters<typeof Kit.Switch<Message>>[1]

/** An on and off switch. `onToggle` receives the value the user asked for. */
export const Switch: (
  props: TagProps<"view", Omit<SwitchOptions, "props"> & Kit.SwitchProps> & { children?: never },
) => JSX.Element = kitTag(Kit.Switch, {
  tag: "view",
  options: ["onToggle"],
  props: ["checked", "disabled", "thumbColor", "trackColor", "iosBackgroundColor"],
})

/** The platform's spinner. */
export const ActivityIndicator: (
  props: TagProps<"view", Kit.ActivityIndicatorProps> & { children?: never },
) => JSX.Element = kitTag(Kit.ActivityIndicator, {
  tag: "view",
  props: ["animating", "color", "size", "hidesWhenStopped"],
})

/** A view inset from the notch, the home indicator and the status bar. */
export const SafeArea: (props: JSX.Elements["view"]) => JSX.Element = kitTag(Kit.SafeArea, {
  tag: "view",
})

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

/**
 * Content drawn only while it is near the screen. `hidden` is the size it keeps while it is not,
 * and `onModeChange` reports when it changes.
 */
export const VirtualView: (
  props: TagProps<"view", { readonly hidden?: Kit.VirtualViewSize | undefined }> & {
    readonly onModeChange?: Listener<Kit.VirtualViewModeChange, Message> | undefined
  },
) => JSX.Element = (props) => {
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
