# The showcase on NitroUI

The same app as [apps/native](../native/), drawn by a different engine. `src/index.ts` imports the
showcase's `App` from `native-example`, unchanged, and mounts it on [NitroUI](https://github.com/margelo/nitro-ui)'s
native views through [effect-ui-nitro](../../packages/effect-ui-nitro/), an Effect UI host for
NitroUI. There is no React in the bundle. The TSX, the models and the controllers are the ones the
Fabric app runs, and so are the e2e tests.

## Running it

effect-ui-nitro's HostKit is native code, so build and install the app once, and again after it changes:

```sh
pnpm install                 # also runs nitro-ui prepare
pnpm ios --device <UDID>     # builds the app and installs it on that simulator
pnpm start                   # NitroUI's dev server on port 8082, for the installed app
```

`pnpm test:ios` runs the e2e tests on the simulator named iPhone 17. Set `E2E_IOS_DEVICE` to a
simulator's name or UDID to use another. It reuses a running dev server. The root's `pnpm typecheck` checks the app with tsc and
effect-ui-tsx-check.

## What the host draws

Everything the showcase uses: views, scroll views, text with nested runs and fonts, inputs, the
kit's `Pressable`, `Pan` and `SafeArea`, `Animation.style`, `Animation.named` and `Animation.set`,
`animationEnd`, the keyboard subscription and Done, the CSS background pattern, and testIDs as
accessibility identifiers. Not yet: scroll events, `scrollTo`, and images.
