# effect-ui-nitro

Effect UI's native element set drawn by [NitroUI](https://github.com/margelo/nitro-ui)'s native
views, with no React. The same TSX, models and controllers that run on React Native's Fabric
through `@effect/ui-native` run here unchanged: this package is the renderer host that Fabric's
side gets from `@effect/ui-native`, written for NitroUI from its MIT packages' public API.

```ts
import "nitro-ui-runtime"
import * as NitroApp from "effect-ui-nitro"
import { App } from "./App.tsx"

NitroApp.register(NitroApp.mount(App, { engine: "NitroUI" }))
```

An app adds two lines of config. `app.json` lists no modules of its own (NitroUI's CLI links
HostKit, this package's native module, as a dependency), and `bunfig.toml` lets NitroUI's bundler
bundle an Effect UI app:

```toml
preload = ["./node_modules/effect-ui-nitro/bundler/preload.ts"]
```

[apps/native-nitro](../../apps/native-nitro/) is the showcase on it.

## What it draws

Effect UI's native element set: views, scroll views, text with nested runs and fonts, and inputs.
From the kit: `Pressable`, `Pan`, `SafeArea`, `Image` (a URL, or an image file the app imports),
`Switch`, `ActivityIndicator`, `RefreshControl`, `Modal` (full screen, as a sheet, or over the app),
`Animation.style` (each key with its own transition), `Animation.named` and `Animation.set` with
`animationEnd`, the keyboard subscription and `Keyboard.Dismiss`, and the CSS background pattern.
Scroll views report React Native's scroll events and `contentSizeChange`, and take `scrollTo`,
`scrollToEnd` and `flashScrollIndicators`. Inputs report `focus`, `blur`, `submit` and
`endEditing`. `testID`s are accessibility identifiers, so UI tests find views as they do on Fabric,
and `AccessibilityInfo.focus` moves VoiceOver to a view.

Controlled values work as Effect UI's hosts promise: a switch the user toggles, a pull on a refresh
control, or an edit to an input goes back to the Model's value once its message has run, if the
Model didn't take it.

The kit's device APIs work as on iOS's Fabric: `Keyboard`, `Dimensions`, `Linking`, `Alert`
(alerts and prompts), `Share`, `Vibration`, `AppState`, `Appearance` and `AccessibilityInfo`, in
every window NitroUI opens.

Not yet: `Drawer`, `InputAccessory` and `StatusBar`, and Android. An element NitroUI has
no view for is drawn as a plain view, with a warning.

## Status

Experimental, and not on npm yet: NitroUI and Nitro are in alpha, and the bundler patch reads lines
of NitroUI's bundler that a release may change (it fails loudly if they do). It lives in this
repository with the showcase it draws, which passes the same e2e tests here as on Fabric.

## Tests

The host runs in Node on a fake NitroUI (`tests/fake/`): a hook makes the host's `nitro.ts` objects
that record each call, and a test plays UIKit's part through the listeners the host gives HostKit.
`pnpm test:nitro`, part of the root's `pnpm test`, runs them with a coverage floor. The files that
only reach NitroUI's natives (`nitro.ts`, `app.ts`, HostKit's spec, and the kit's re-exports) are
left out of it: the showcase's e2e tests run them on the simulator.

## Layout

```
src/
  index.ts      register and mount, and the app's appearance
  app.ts        an Effect UI app on each window NitroUI opens
  device/       the device the kit's device APIs read: the keyboard, the window's size, and React
                Native's iOS modules, on HostKit
  nitro.ts      NitroUI and HostKit: the one module that names their natives
  style/        React Native's style, read into what NitroUI's views take: colors, layout, looks,
                borders, text runs, patterns, traits and the kit's controls
  host/         Effect UI's Renderer.Host on NitroUI
    host.ts       the renderer's tree, mirrored into NitroUI's views
    commit.ts     between renders: which views to set, then one layout of the tree
    paint.ts      a node's views from its style, by element
    painted.ts    what each view was last given, so a commit sets only what changed
    gestures.ts   press and pan events from NitroUI's gesture recognizers
    animation.ts  the kit's Animation.style and Animation.set, as UIKit animators
    image.ts      an image's source, loaded into NitroUI's image view
    modal.ts      a modal's own view controller, presented over the app
    layout.ts     a layout, set on NitroUI's layout engine
    views.ts      a view put into NitroUI's view tree and layout tree together
  kit/          @effect/ui-native/kit as NitroUI's bundler resolves it: the kit's own modules,
                with the few that reach React Native's Fabric replaced
  native/       HostKit's spec, for what NitroUI's views don't have yet
ios/            HostKit in Swift: rich text, inputs, accessibility, gestures, scroll views,
                controls, and the device
bundler/        the plugin NitroUI's bundler runs for an Effect UI app, and the preload that adds it
tests/          the style readers, the device and the host in Node, the host on a fake NitroUI
  fake/         NitroUI's natives as objects that record their calls, and the hook that installs them
```
