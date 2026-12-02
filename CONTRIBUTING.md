# Contributing

Use Node 24 or later and pnpm 10.

```sh
pnpm install
pnpm check
```

`pnpm check` builds the packages, compiles the examples, type checks everything with TypeScript 7 and TypeScript 6 and with effect-ui-tsx-check, checks formatting with Oxfmt, lints with Oxlint and ESLint using this repository's own plugins, and runs the tests. `pnpm format` applies the formatter, and `pnpm generate` compiles the examples on their own.

```text
packages/
  effect-ui-tsx/    model/, controller/, component/ and the JSX runtime/
  compiler/         the compiler, its CLI, watcher, and Vite and esbuild plugins
  check/            effect-ui-tsx-check: the translation of views, the program and its CLI
  typescript-plugin/ the editor plugin: the checker's translation in TypeScript's language service
  vscode/           the VS Code extension, which brings the plugin to VS Code's TypeScript
  lint-rules/       the rules, written once
  eslint-plugin/    eslint-plugin-effect-ui-tsx
  oxlint-plugin/    oxlint-plugin-effect-ui-tsx
  effect-ui-nitro/  Effect UI's native element set on NitroUI, and HostKit, its Swift module
apps/               a React host with islands, a task board, and the native showcase on React
                    Native's Fabric and on NitroUI
docs/               the feature guide, split out of the README
examples/           small features and the page that mounts them
tests/              DOM, native, compiler and lint tests, and type fixtures
```

The tests bundle the examples with esbuild, mount them on the real Effect UI browser host in a DOM, and drive them with DOM events. The compiler tests run the CLI, the watcher and real esbuild builds against copies of an example. The lint test runs the same sources through ESLint and Oxlint and expects the same reports. The checker tests translate every view in the repository and check that each copied piece stays on its line, check fixture projects in both modes with both TypeScript 6 and TypeScript 7, and run the CLI, once and watching a project as it changes. The plugin tests run a real tsserver on a fixture and expect the CLI's diagnostics, the checked types on hover, completion, formatting, and recovery from a view that stops parsing while it is edited. Another tsserver loads the plugin as VS Code loads the extension's, from the extension as it is packaged. `pnpm package:vscode` packages it as a `.vsix`, and `pnpm stress:check` times the checker on a generated project of 200 features. The native tests mount the kit's tags and the showcase on Effect UI's test host, and effect-ui-nitro's run its host on a fake NitroUI. Coverage of every published package is gated at 100%. effect-ui-nitro, which isn't published yet, is gated as a whole (see [its README](packages/effect-ui-nitro/README.md#tests)).

The native showcase's e2e tests drive the app on the iOS simulator and the Android emulator, on Fabric from [apps/native](apps/native/) and on NitroUI from [apps/native-nitro](apps/native-nitro/). They need Xcode or Android Studio, so `pnpm check` doesn't run them: each app's README says how.

The [feature authoring skill](.agents/skills/effect-ui-tsx/SKILL.md) summarizes the conventions for coding assistants.

## Conventions

- **A folder per concept.** The runtime has `model/`, `controller/`, `component/`, `runtime/` and `checked/`, the types the checker reads views against. The compiler has `source/`, `feature/`, `output/`, `watch/`, `predicates/`, `exceptions/`, `exhaustive/` and one folder per integration. The checker has `translate/`, `mapping/`, `program/`, `engine/`, `watch/`, `report/`, `predicates/`, `exceptions/`, `exhaustive/` and `cli/`, and the editor plugin `language/`, `diagnostics/`, `display/`, `formatting/`, `project/`, `service/` and `exhaustive/`.
- **Imports are rooted at `src/`**, with no extension: `from "src/feature/compile"`. `scripts/rewrite-imports.ts` turns them into relative paths in `dist` after a build.
- **Every branch and loop body is a block**, even a single `return`. The `curly` lint rule enforces it.
- **A match returns early.** There is no `switch` and no `else`: each case is an `if` that returns, and a match over a union ends with `return assertUnreachable(value)`, so a member added later is a type error. ESLint enforces both, outside the fixtures that stand for users' views.
- **One exception per file** in `exceptions/`, named with an `Exception` suffix.
- **Effect code is named and traceable.** Pipeline steps are `Effect.fn("compiler.step")` or carry a span, conditions on paths and names are predicates in `predicates/`, and the folder convention of a feature is written once in `feature/layout.ts`.
- **DOM tests run their effects with `runDom`** from `tests/support.ts`, which uses Effect's Node scheduler. Under happy-dom the default scheduler can leave a fiber unwoken, or keep the test process alive, once a feature has a mount, a subscription or a query.
- **Generated `.effect-ui.ts` files are not committed.** `pnpm generate` writes them for the examples.

## Releasing

A package is released when its version in its `package.json` is not on npm yet. Each change a user can see goes in its `CHANGELOG.md`, under the new version.

```sh
git switch main && git pull
pnpm install --frozen-lockfile
pnpm check                      # builds every dist, and runs every check
pnpm -r publish --otp <code>    # publishes each package whose version npm does not have, in dependency order
```

`pnpm -r publish` writes each `workspace:` dependency as the version it stands for, publishes from `main` alone, and skips a version npm already has. npm's one-time password expires in seconds, so publish only once the checks have passed. Once npm serves the release, which can take a few minutes, `pnpm verify:release` installs it into a fresh project, as a user would, and expects the checker to report what `tsc` passes. Then tag each package published, as `git tag @priemskiyyy/effect-ui-tsx-check@0.1.0`, and push the tags.

The VS Code extension is published apart, from the `.vsix` that `pnpm package:vscode` writes, with a token of the publisher named in `packages/vscode/package.json`:

```sh
pnpm package:vscode
pnpm dlx @vscode/vsce publish --packagePath packages/vscode/dist/effect-ui-tsx.vsix
pnpm dlx ovsx publish packages/vscode/dist/effect-ui-tsx.vsix   # Open VSX, for VSCodium, Cursor and others
```
