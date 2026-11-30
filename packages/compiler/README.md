# @priemskiyyy/effect-ui-tsx-compiler

The optional compiler for [effect-ui-tsx](https://github.com/priemskiyyy/effect-ui-tsx). It reads a feature's `module({ name })` declaration, finds its model, controller and view by convention, and writes the module that assembles them.

```sh
pnpm add -D @priemskiyyy/effect-ui-tsx-compiler
```

Add the suffix of the generated files to `tsconfig.json`, and ignore `*.effect-ui.ts` in Git:

```json
{ "compilerOptions": { "moduleSuffixes": [".effect-ui", ""] } }
```

## Run it

| How           | Use                                                                |
| ------------- | ------------------------------------------------------------------ |
| In Vite       | `effectUiTsx()` from `@priemskiyyy/effect-ui-tsx-compiler/vite`    |
| In esbuild    | `effectUiTsx()` from `@priemskiyyy/effect-ui-tsx-compiler/esbuild` |
| Once          | `effect-ui-tsx src/filter-field src/search`                        |
| While editing | `effect-ui-tsx --watch src/filter-field src/search`                |
| From a script | `compileFeature(directory)`, or `compileFeatureEffect(directory)`  |

Both plugins find every feature below the project root: each folder with a `module.ts` that declares one. Pass `{ features: ["src/filter-field"] }` to the Vite plugin, or a list to the esbuild plugin, to name them instead.

```ts
// vite.config.ts
import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/vite"
import { defineConfig } from "vite"

export default defineConfig({ plugins: [effectUiTsx()] })
```

```ts
import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/esbuild"
import { build } from "esbuild"

await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  outdir: "dist",
  plugins: [effectUiTsx()],
})
```

- **They compile before a build and again when a feature's file changes**, in watch mode and in the Vite dev server.
- **They resolve `./module` to the generated module**, ahead of the authored `module.ts`.
- **They give a feature's TSX this package's JSX** whatever the project's own JSX setting is, so a React application can hold features too.
- **A mistake in a feature is a build error** at the authored file and line.

In a React application, keep React's own plugin away from the feature folders. Its Fast Refresh treats a feature's view as a React component and swallows edits to it until a reload:

```ts
react({ exclude: [/\/src\/features\//, /\/node_modules\//] })
```

A bundler without a plugin works as well: run the command line first, and put `.effect-ui.ts` at the front of the bundler's resolved extensions.

The compiler never overwrites a file it did not write, and replaces its outputs all or none.

## Choose how it connects files

| Declaration                                         | Controller                                      | View                                |
| --------------------------------------------------- | ----------------------------------------------- | ----------------------------------- |
| `module({ name: "FilterField" })`                   | Discover the single `controller/*Controller.ts` | Discover `view/FilterFieldView.tsx` |
| `module({ name: "FilterField", controller })`       | Use the named local import                      | Discover the view                   |
| `module({ name: "FilterField", controller, view })` | Use the named local import                      | Use the named local import          |

All three use the model exported from `model/model.ts`. Explicit selection works with aliased named imports and with files in other folders inside the feature:

```ts
import { module } from "effect-ui-tsx"
import { searchController as controller } from "./logic/search"
import { CompactSearch as view } from "./presentation/CompactSearch"

module({ name: "FilterField", controller, view })
```

## Without the compiler

Everything the compiler writes can be written by hand, and then there is nothing to run or configure. The [counter example](https://github.com/priemskiyyy/effect-ui-tsx/blob/main/examples/counter.tsx) is the whole of it.

| With the compiler                 | By hand                                                   |
| --------------------------------- | --------------------------------------------------------- |
| `module({ name: "FilterField" })` | `component({ name: "FilterField", controller, view })`    |
| `controller()` from `../module`   | `controller(filterModel)` from `effect-ui-tsx`            |
| `View` from `../module`           | `View<typeof filterController>` from `effect-ui-tsx`      |
| `ViewProps` from `../module`      | `ViewProps<typeof filterController>` from `effect-ui-tsx` |

## Diagnostics

The compiler reports a problem in a feature with a code, the file and the position:

| Code     | Meaning                                                     |
| -------- | ----------------------------------------------------------- |
| `EUI100` | A feature file is not written the way the compiler reads it |
| `EUI101` | A file does not import what its role in the feature needs   |
| `EUI102` | An action has a name that Effect UI reserves                |
| `EUI103` | The view is not a named export                              |
| `EUI104` | A module option does not name an import from this feature   |
| `TS…`    | TypeScript could not parse the file                         |
