# The native showcase

The effect-ui-tsx landing page as a native app: TSX views drawn by Effect UI's native renderer on
React Native's Fabric, with no React in the bundle. It has the live counter beside its code, a
swipeable card deck, springs and timings on the native driver, the keyboard as a subscription,
and a typed, keyed task list, in light and dark.

## Layout

```
src/
  main.ts       the Fabric entry: mounts App, provides ApplyScheme and, in development, the devtools
  index.ts      what another engine's entry mounts, such as the NitroUI example: App and ApplyScheme
  App.tsx       the page, and the scheme it is shown in
  scheme.ts     ApplyScheme, the one Command each engine provides
  features/     one folder per feature: model, controller, view, and an index that assembles them
  sections/     the page's parts that hold no state: header, hero, features, footer
  ui/           the landing page's design: theme, elevations, windows, buttons, the code window
tests/          the same app in Node on Effect UI's test host, and e2e tests that drive it on a
                simulator or an emulator by its testIDs
```

## Running it

Build and install the development app once, then start Metro:

```sh
pnpm ios      # builds the app and installs it on the iOS simulator
pnpm android  # or on the running Android emulator
pnpm start    # Metro, for the installed app
```

`pnpm test:ios` runs the e2e tests on the iPhone 17 Pro simulator, and `pnpm test:android` on the
running Android emulator. Both reuse a running Metro. Two tests run on iOS only for now: the
emulator's hardware keyboard keeps its soft keyboard down, and Effect UI's `Pan` does not yet take
a drag inside a scroll view on Android. The root's `pnpm test` runs [the Node test](tests/showcase.test.ts).

## Devtools

In development the app sends its message log to Effect UI's devtools. Run `pnpm devtools` and
open the page it prints to follow each message, Model change and Command as you use the app. The
same server speaks MCP at `http://127.0.0.1:4774/mcp`, so an agent can list the app's instances
and read their state. The simulator reaches the server at 127.0.0.1. A phone needs the Mac's
address in `DevToolsHeadless.layer({ server })`.
