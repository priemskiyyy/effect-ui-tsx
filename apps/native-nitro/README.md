# The showcase on NitroUI

The same app as [apps/native](../native/), drawn by a different engine. `src/index.ts` imports the
showcase's `App` from `native-example`, unchanged, and mounts it on [NitroUI](https://github.com/margelo/nitro-ui)'s
native views through an Effect UI host written for NitroUI in this folder. There is no React in
the bundle. The TSX, the models and the controllers are the ones the Fabric app runs,
and so are the e2e tests.

The host is written from NitroUI's MIT packages and their public API.

## Layout

```
src/
  index.ts      the entry: NitroUI's runtime, then App mounted with this engine's ApplyScheme
  app.ts        register and mount: an Effect UI app on each window NitroUI opens
  device.ts     the device the kit's Keyboard and Dimensions read: the keyboard, the window's size
  nitro.ts      NitroUI and HostKit: the one module that names their natives
  style/        React Native's style, read into what NitroUI's views take: colors, layout, looks,
                borders, text runs, patterns and traits. Pure, and tested in Node
  host/         Effect UI's Renderer.Host on NitroUI
    host.ts       the renderer's tree, mirrored into NitroUI's views
    commit.ts     between renders: which views to set, then one layout of the tree
    paint.ts      a node's views from its style, by element
    painted.ts    what each view was last given, so a commit sets only what changed
    gestures.ts   press and pan events from NitroUI's gesture recognizers
    animation.ts  the kit's Animation.style and Animation.set, as UIKit animators
    layout.ts     a layout, set on NitroUI's layout engine
    views.ts      a view put into NitroUI's view tree and layout tree together
  kit/          @effect/ui-native/kit as the bundler resolves it here: the kit's own modules, with
                the few that reach React Native's Fabric (Css, Image, Animation's set) replaced
Modules/HostKit a local Nitro module for what NitroUI's views do not have yet: rich text, input
                styling and events, accessibility identifiers, a pan's axis, dot patterns, and
                scroll views that make room for the keyboard
bundler/        module aliases for NitroUI's bundler, so the bundle holds one copy of effect,
                @effect/ui and @effect/ui-native, and effect-ui-tsx's kit tags use the kit above
ios/            the Xcode project NitroUI's CLI builds
tests/          style/ in Node, and the showcase's e2e tests on the simulator
```

## Running it

HostKit is native code, so build and install the app once, and again after it changes:

```sh
pnpm install                 # also runs nitro-ui prepare
pnpm ios --device <UDID>     # builds the app and installs it on that simulator
pnpm start                   # NitroUI's dev server on port 8082, for the installed app
```

`pnpm test:ios` runs the e2e tests on the simulator named iPhone 17. Set `E2E_IOS_DEVICE` to a
simulator's name or UDID to use another. It reuses a running dev server. The root's `pnpm test`
runs the host's Node tests, and `pnpm typecheck` checks the app with tsc and effect-ui-tsx-check.

## What the host draws

Everything the showcase uses: views, scroll views, text with nested runs and fonts, inputs, the
kit's `Pressable`, `Pan` and `SafeArea`, `Animation.style`, `Animation.named` and `Animation.set`,
`animationEnd`, the keyboard subscription and Done, the CSS background pattern, and testIDs as
accessibility identifiers. Not yet: scroll events, `scrollTo`, and images.
