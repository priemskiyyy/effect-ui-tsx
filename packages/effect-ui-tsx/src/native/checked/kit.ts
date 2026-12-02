// What "effect-ui-tsx/native/kit" is to effect-ui-tsx-check. Each kit tag's props are read for the
// message of the feature it is used in, so `<Pressable onPress={…}>` is checked against that
// feature's actions, and its children count as a view's do. It exists only as types.
import type * as Kit from "@effect/ui-native/kit"
import type { Entry } from "@effect/ui/RouterStack"
import type { Node } from "src/checked/core"
import type { KitProps, KitTag, ViewContent } from "src/native/checked/jsx-runtime"
import type { ActivityIndicatorOwn, RefreshControlOwn, SwitchOwn } from "src/native/kit/controls"
import type { PanOwn } from "src/native/kit/gestures"
import type { ModalOwn, VirtualViewOwn } from "src/native/kit/layout"
import type { ImageOwn } from "src/native/kit/media"
import type { LinkOwn, PressableOwn } from "src/native/kit/press"
import type { ElementProps } from "src/native/runtime/vocabulary"
import type { ActionMessage } from "src/runtime/jsx"

// A view's props without those the kit element takes, and its own, with a view's children.
type On<Own, Msg> = Omit<
  ElementProps<"view", Msg> & { readonly children?: ViewContent },
  keyof Own
> &
  Own

interface PressableKit extends KitProps {
  readonly props: On<PressableOwn<this["Msg"]>, this["Msg"]>
}
interface LinkKit extends KitProps {
  readonly props: On<LinkOwn<this["Msg"]>, this["Msg"]>
}
interface ImageKit extends KitProps {
  readonly props: On<ImageOwn, this["Msg"]>
}
interface PanKit extends KitProps {
  readonly props: On<PanOwn<this["Msg"]>, this["Msg"]>
}
interface SwitchKit extends KitProps {
  readonly props: On<SwitchOwn<this["Msg"]>, this["Msg"]>
}
interface ActivityIndicatorKit extends KitProps {
  readonly props: On<ActivityIndicatorOwn, this["Msg"]>
}
interface RefreshControlKit extends KitProps {
  readonly props: On<RefreshControlOwn<this["Msg"]>, this["Msg"]>
}
interface ModalKit extends KitProps {
  readonly props: On<ModalOwn<this["Msg"]>, this["Msg"]>
}
interface SafeAreaKit extends KitProps {
  readonly props: On<{}, this["Msg"]>
}
interface VirtualViewKit extends KitProps {
  readonly props: On<VirtualViewOwn<this["Msg"]>, this["Msg"]>
}

export declare const Pressable: KitTag<PressableKit>
export declare const Link: KitTag<LinkKit>
export declare const Image: KitTag<ImageKit>
export declare const Pan: KitTag<PanKit>
export declare const Switch: KitTag<SwitchKit>
export declare const ActivityIndicator: KitTag<ActivityIndicatorKit>
export declare const RefreshControl: KitTag<RefreshControlKit>
export declare const Modal: KitTag<ModalKit>
export declare const SafeArea: KitTag<SafeAreaKit>
export declare const VirtualView: KitTag<VirtualViewKit>

/** The screens a router has opened. Each screen is drawn on its own host, so it needs nothing. */
export declare function Stack<A>(
  props: On<
    {
      readonly entries: ReadonlyArray<Entry<A>>
      readonly screen: (entry: Entry<A>) => Node<never>
      readonly transition?: Kit.StackTransition.StackTransition<any> | undefined
    },
    ActionMessage
  >,
): Node<never>
