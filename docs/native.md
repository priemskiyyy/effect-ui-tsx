# Native views

`effect-ui-tsx/native` writes features for [Effect UI's native element set](https://github.com/Effect-TS/ui), `@effect/ui-native`, which draws each element as a real native view through React Native's Fabric, without React. The model and the controller are the ones you write for the web. Only the view's tags change. Back to the [README](../README.md).

```tsx
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { Pressable } from "effect-ui-tsx/native/kit"

const counterModel = model({ count: 0 })

const counterController = controller(counterModel).actions(({ on, reset }) => ({
  increment: on({}, (state) => ({ count: state.count + 1 })),
  restart: reset("count"),
}))

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <view style={{ padding: 24, gap: 12 }}>
    <text testID="count" style={{ fontSize: 64, fontWeight: "700" }}>
      {state.count}
    </text>
    <Pressable testID="increment" onPress={action.increment} pressedStyle={{ opacity: 0.6 }}>
      <text>Clicked {state.count} times</text>
    </Pressable>
  </view>
)

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})
```

[apps/native](../apps/native/) is the landing page as a native app: the counter beside its code, a swipeable card deck, springs on the native driver, the keyboard as a subscription, a keyed task list that asks before clearing, the platform's own image, switch, spinner, pull to refresh and sheet, and sharing, in light and dark, with e2e tests that drive it on the iOS simulator and the Android emulator. [apps/native-nitro](../apps/native-nitro/) mounts the same `App` on [NitroUI](https://github.com/margelo/nitro-ui) instead of Fabric, through [effect-ui-nitro](../packages/effect-ui-nitro/), an Effect UI host for NitroUI: the views and controllers do not depend on the engine that draws them, and the same e2e tests pass on both.

## Set up an Expo app

Install the native element set with the snapshot of Effect UI the package is built against:

```sh
pnpm add effect-ui-tsx effect \
  "@effect/ui@https://pkg.pr.new/Effect-TS/ui/@effect/ui@9a74c82" \
  "@effect/ui-native@https://pkg.pr.new/Effect-TS/ui/@effect/ui-native@9a74c82"
```

Point Babel and TypeScript at the native JSX runtime, and let Effect UI configure Metro:

```js
// babel.config.cjs
module.exports = {
  presets: [["babel-preset-expo", { jsxImportSource: "effect-ui-tsx/native" }]],
}
```

```ts
// metro.config.ts
import * as NativeMetro from "@effect/ui-native/NativeMetro"
import ExpoMetro from "expo/metro-config"

export default NativeMetro.withEffectUi(ExpoMetro.getDefaultConfig(import.meta.dirname))
```

```json
{ "compilerOptions": { "jsx": "react-jsx", "jsxImportSource": "effect-ui-tsx/native" } }
```

The app's entry mounts the root component on each surface native starts, in place of `registerRootComponent`. There is no React in the bundle:

```ts
import * as NativeApp from "@effect/ui-native/NativeApp"
import { Counter } from "./Counter.tsx"

NativeApp.register(NativeApp.mount(Counter, {}))
```

Expo's TypeScript setup expects React's types, so run Expo with `EXPO_NO_TYPESCRIPT_SETUP=1`.

## Tags

The native element set has four tags. Each is one of Effect UI's native builders, and each prop one of the builder's calls.

| Tag        | Is                     | Holds                           |
| ---------- | ---------------------- | ------------------------------- |
| `<view>`   | A view                 | Views, never bare text          |
| `<scroll>` | A scroll view          | Views, never bare text          |
| `<text>`   | A text view            | Text, numbers and nested `text` |
| `<input>`  | A single-line text box | Nothing: its text is `value`    |

Text outside a `<text>` is a type error, as on the phone, where only a text view can draw it. Styles are React Native's, checked per tag: `fontSize` on a `<view>` is an error. A `style` takes a list too, where `false`, `null` and `undefined` are skipped:

```tsx
<view style={[card, selected && { borderColor: accent }]} />
```

Events are `on` and the event's name, as `onLayout` or `onSubmit`, each typed with its payload. A handler returns the feature's message, or a tuple of a handler and options:

```tsx
<input
  value={state.draft}
  onInput={(event) => action.type(event.value)}
  onSubmit={[() => action.add(), { preventDefault: true }]}
/>
```

`key`, `ref`, `onMount` and `apply` work as on the web. `apply` takes one or a list of functions of the builder, which is how a view uses the kit's combinators, such as `Animation.style`.

## The kit as tags

`effect-ui-tsx/native/kit` has the kit's elements as tags. A tag takes the kit's options as props, the kit's own props, such as `pressedStyle`, beside them, and the rest, such as `style`, `testID` and the children, go to the view the kit makes.

| Tag                   | Does                                                                    |
| --------------------- | ----------------------------------------------------------------------- |
| `<Pressable>`         | `onPress`, `onPressIn`, `onPressOut`, `onLongPress`, and `pressedStyle` |
| `<Link>`              | A pressable that opens `href`                                           |
| `<Image>`             | An image from `source`                                                  |
| `<Pan>`               | A drag: `onStart`, `onMove`, `onEnd` and `onCancel`, along an `axis`    |
| `<Switch>`            | An on and off switch, with `onToggle`                                   |
| `<ActivityIndicator>` | The platform's spinner                                                  |
| `<RefreshControl>`    | Pull to refresh for the `<scroll>` it's in, with `onRefresh`            |
| `<Modal>`             | Content over the screen while it is rendered, with `onRequestClose`     |
| `<SafeArea>`          | A view inset from the notch and the home indicator                      |
| `<Stack>`             | A router's screens, with a `transition`                                 |
| `<VirtualView>`       | Content drawn only while it is near the screen                          |

The kit's other modules, such as `Animation`, `Keyboard` and `Appearance`, are used from `@effect/ui-native/kit` as they are.

## Animation, gestures and the keyboard

`Animation.style` animates `opacity` and `transform` on React Native's native driver, so frames run on the UI thread. A view states where a style should be, and a render that changes it animates there:

```tsx
<view
  apply={Animation.style(
    { transform: [{ translateX: state.open ? 220 : 0 }] },
    Animation.spring({ stiffness: 170, damping: 9 }),
  )}
/>
```

A drag that renders on every move is slow. Name the view, and move it from the pan's handler with `Animation.set`, which shows a style with no render. Return a message only when the gesture ends:

```tsx
<Pan
  axis="x"
  onMove={(gesture) => {
    Animation.set(id("card"), { transform: [{ translateX: gesture.dx }] })
    return undefined
  }}
  onEnd={(gesture) => action.released({ dx: gesture.dx, vx: gesture.vx })}
  apply={[Animation.named(id("card")), Animation.style({ transform: [{ translateX: 0 }] }, settle)]}
/>
```

`id` comes with the view's props, and is unique to each copy of the feature.

`apply` also sets a native prop Effect UI has no prop for, by name. On iOS, a page that scrolls makes room for the keyboard and lifts the focused field above it this way:

```tsx
<scroll apply={(scroll) => scroll.prop("automaticallyAdjustKeyboardInsets", true)}>
```

The keyboard is a subscription, and dismissing it a Command:

```ts
controller(keyboardModel)
  .actions(({ on }) => ({
    moved: on({ height: Schema.Number }, (state, { height }) => ({ ...state, height })),
    done: on({}, (state) => state).run(() => Keyboard.Dismiss.make({}).pipe(Command.asNoop)),
  }))
  .subscriptions(({ action }) => [
    Keyboard.onChange((keyboard) => action.moved({ height: keyboard?.height ?? 0 })),
  ])
```

## Test

A native feature runs in Node on Effect UI's test host, found by its `testID`. Before the tests, load `@effect/ui-native`'s module loader, which reads React Native's Flow sources, as [tests/native-loader.ts](../tests/native-loader.ts) does:

```sh
node --import ./tests/native-loader.ts --test
```

[tests/native.test.ts](../tests/native.test.ts) mounts the kit's tags this way, presses, drags and toggles them, and reads what they draw.

On a device, the same `testID` is the view's accessibility identifier, so an e2e test finds it there. [apps/native/tests](../apps/native/tests/) uses [e2e](https://e2e.com) to drive the showcase on an iPhone simulator and an Android emulator, and mounts it in Node on the test host.

## Devtools

Effect UI's devtools follow a native app as they follow a page. Provide `DevToolsHeadless.layer({ host: "native" })` in development, run `effect-ui-devtools`, and open the page it prints: each message, Model change and Command as you use the app. Its MCP server lets an agent read the app's instances and their state.

## The type checker

[effect-ui-tsx-check](../packages/check/README.md) reads native views as it reads HTML ones. Each handler is checked against its own feature, the kit's tags included, so another feature's action passed to `<Pressable onPress>` is an error. What a component requires flows up through views and kit tags to `NativeApp.mount`. Nothing to set up: a project whose `jsxImportSource` is `effect-ui-tsx/native`, or a file with that pragma, is read as native.
