import type * as Native from "@effect/ui-native/Native"
import * as Kit from "@effect/ui-native/kit"
import type { JSX } from "src/native/runtime/jsx"
import { kitTag, type Message, type TagProps } from "src/native/kit/tag"

/** What a `Switch` takes beside a view's props, `onToggle` returning `Msg`. It holds nothing. */
export type SwitchOwn<Msg> = Omit<Parameters<typeof Kit.Switch<Msg>>[1], "props"> &
  Kit.SwitchProps & { readonly children?: never }
/** What an `ActivityIndicator` takes beside a view's props. It holds nothing. */
export type ActivityIndicatorOwn = Kit.ActivityIndicatorProps & { readonly children?: never }

/** An on and off switch. `onToggle` receives the value the user asked for. */
export const Switch: (props: TagProps<"view", SwitchOwn<Message>>) => JSX.Element = kitTag(
  Kit.Switch,
  {
    tag: "view",
    options: ["onToggle"],
    props: ["checked", "disabled", "thumbColor", "trackColor", "iosBackgroundColor"],
  },
)

/** The platform's spinner. */
export const ActivityIndicator: (props: TagProps<"view", ActivityIndicatorOwn>) => JSX.Element =
  kitTag(Kit.ActivityIndicator, {
    tag: "view",
    props: ["animating", "color", "size", "hidesWhenStopped"],
  })

/** What a `RefreshControl` takes. It holds nothing. */
export interface RefreshControlOwn<Msg> extends Kit.RefreshControlStyle {
  /** Whether the spinner shows: set it from `onRefresh`, and back once the work is done. */
  readonly refreshing: boolean
  /** The message a pull sends. */
  readonly onRefresh?: (() => Msg | undefined) | undefined
  readonly children?: never
}

/**
 * Pull to refresh for the `scroll` it's among the children of. `refreshing` is controlled: the
 * spinner stays only while it is `true`.
 */
export const RefreshControl: (props: TagProps<"view", RefreshControlOwn<Message>>) => JSX.Element =
  kitTag(
    (
      h: Native.H<Message>,
      options: Pick<RefreshControlOwn<Message>, "refreshing" | "onRefresh"> & {
        readonly props: Kit.RefreshControlStyle
      },
    ) => {
      const control = Kit.RefreshControl(h).refreshing(options.refreshing).style(options.props)
      return options.onRefresh === undefined ? control : control.on("refresh", options.onRefresh)
    },
    {
      tag: "view",
      options: ["refreshing", "onRefresh"],
      props: [
        "tintColor",
        "title",
        "titleColor",
        "colors",
        "progressBackgroundColor",
        "size",
        "progressViewOffset",
      ],
    },
  )
