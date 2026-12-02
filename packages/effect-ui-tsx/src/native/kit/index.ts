/**
 * The native kit's elements as TSX tags: `<Pressable>`, `<Link>`, `<Image>`, `<Pan>`, `<Switch>`,
 * `<ActivityIndicator>`, `<RefreshControl>`, `<Modal>`, `<SafeArea>`, `<Stack>` and
 * `<VirtualView>`.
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
export { ActivityIndicator, RefreshControl, Switch } from "src/native/kit/controls"
export { Pan } from "src/native/kit/gestures"
export { Modal, SafeArea, Stack, VirtualView } from "src/native/kit/layout"
export { Image } from "src/native/kit/media"
export { Link, Pressable } from "src/native/kit/press"
