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
`Switch`, `ActivityIndicator`, `RefreshControl`, `Animation.style`, `Animation.named` and
`Animation.set` with `animationEnd`, the keyboard subscription and `Keyboard.Dismiss`, and the CSS
background pattern. Scroll views report React Native's scroll events and `contentSizeChange`, and
take `scrollTo` and `scrollToEnd`. `testID`s are accessibility identifiers, so UI tests find views
as they do on Fabric.

## Layout

```
src/
  index.ts      register and mount, and the app's appearance
  app.ts        an Effect UI app on each window NitroUI opens
  device.ts     the device the kit's Keyboard and Dimensions read: the keyboard, the window's size
  nitro.ts      NitroUI and HostKit: the one module that names their natives
  style/        React Native's style, read into what NitroUI's views take: colors, layout, looks,
                borders, text runs, patterns, traits and the kit's controls. Pure, and tested in
                Node
  host/         Effect UI's Renderer.Host on NitroUI
    host.ts       the renderer's tree, mirrored into NitroUI's views
    commit.ts     between renders: which views to set, then one layout of the tree
    paint.ts      a node's views from its style, by element
    painted.ts    what each view was last given, so a commit sets only what changed
    gestures.ts   press and pan events from NitroUI's gesture recognizers
    animation.ts  the kit's Animation.style and Animation.set, as UIKit animators
    image.ts      an image's source, loaded into NitroUI's image view
    layout.ts     a layout, set on NitroUI's layout engine
    views.ts      a view put into NitroUI's view tree and layout tree together
  kit/          @effect/ui-native/kit as NitroUI's bundler resolves it: the kit's own modules,
                with the few that reach React Native's Fabric replaced
  native/       HostKit's spec, for what NitroUI's views don't have yet
ios/            HostKit in Swift
bundler/        the plugin NitroUI's bundler runs for an Effect UI app, and the preload that adds it
tests/          style/ in Node
```
