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
  host/         Effect UI's Renderer.Host on NitroUI: nodes, styles, text, layout, gestures and
                animation, mapped onto NitroUI's views and its layout engine (Yoga, as app.json picks)
  kit/          @effect/ui-native/kit as the bundler resolves it here: the kit's own modules, with
                the few that reach React Native's Fabric (Css, Image, Animation's set) replaced
Modules/HostKit a local Nitro module for what NitroUI's views do not have yet: rich text, input
                styling and events, accessibility identifiers, a pan's axis, dot patterns, and
                scroll views that make room for the keyboard
bundler/        module aliases for NitroUI's bundler, so the bundle holds one copy of effect,
                @effect/ui and @effect/ui-native, and effect-ui-tsx's kit tags use the kit above
ios/            the Xcode project NitroUI's CLI builds
tests/          the host's pure parts in Node, and the showcase's e2e tests on the simulator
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
