# effect-ui-tsx

[![Check](https://github.com/priemskiyyy/effect-ui-tsx/actions/workflows/check.yml/badge.svg)](https://github.com/priemskiyyy/effect-ui-tsx/actions/workflows/check.yml)

Write [Effect UI](https://github.com/Effect-TS/ui) components as a model, a controller and a plain TSX view.

```tsx
import { component, controller, model, type View } from "effect-ui-tsx"

const counterModel = model({ count: 0 })

const counterController = controller(counterModel).actions(({ on, reset }) => ({
  increment: on({}, (state) => ({ count: state.count + 1 })),
  restart: reset("count"),
}))

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <div>
    <button type="button" onClick={action.increment}>
      Clicked {state.count} times
    </button>
    <button type="button" disabled={state.count === 0} onClick={action.restart}>
      Restart
    </button>
  </div>
)

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})
```

`Counter` is an ordinary Effect UI component with a model schema, tagged messages and an exhaustive update table. Mount it with the Effect UI browser host:

```ts
import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"

Effect.runFork(Layer.launch(BrowserHost.mount(Counter, {}, document.getElementById("app")!)))
```

- **Works with no tooling.** The package is a JSX runtime and three functions. Any bundler that handles TSX works as it is.
- **An optional compiler removes the wiring.** Declare `module({ name: "FilterField" })` and it finds the model, controller and view by convention.
- **Typed from the model outwards.** `state`, every `action`, and every event payload are inferred. A wrong field, payload or event is reported where you wrote it.
- **Native apps from the same features.** [`effect-ui-tsx/native`](docs/native.md) draws the view as real native views through Effect UI's native element set, with no React. The model and the controller do not change.
- **Types that flow through JSX, with [effect-ui-tsx-check](packages/check/README.md).** It reads views as TypeScript reads Effect UI's builder code, so another feature's action passed to a handler, and a service nobody provides, are errors that `tsc` misses. [The VS Code extension](packages/vscode/README.md) shows them as you type.

> [!NOTE]
> Effect UI is experimental and has no npm release yet. This package is built against a pinned snapshot of it, and both can change.

## Features

A controller is a chain. Each step declares one thing the feature has, and the view receives it typed.

| Feature            | You write                                                                                              | Guide                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| State and actions  | `model({ count: 0 })`, then `on`, `set` and `reset` in `.actions()`                                    | [State and messages](docs/guide.md#model-state-and-messages)     |
| Props and events   | `.props()`, `.events()`, and `.emit()` on an action                                                    | [Props and events](docs/guide.md#props-and-events)               |
| Slots              | `.slots("title", "children")`, placed in the view as `slots.title`                                     | [Slots](docs/guide.md#slots)                                     |
| Commands           | `.run()` on an action: requests that replace, cancel and report back                                   | [Commands](docs/guide.md#commands)                               |
| Queries            | `.queries()` and `.keyedQueries()`: cached data beside the state, with paged lists and `.loadMore()`   | [Queries](docs/guide.md#queries)                                 |
| Document head      | `.head()`: the page title from state, props and query results                                          | [The document head](docs/guide.md#the-document-head)             |
| Shared state       | `.reads()`: an atom several features read and write                                                    | [Shared state](docs/guide.md#shared-state)                       |
| Subscriptions      | `.subscriptions()`: streams and document events while the feature is mounted                           | [Subscriptions](docs/guide.md#subscriptions)                     |
| Components as tags | `<FilterField placeholder="…" onChanged={…} />`, with `fallback`, `onFailure`, `slots` and `keepAlive` | [Compose with Effect UI](docs/views.md#compose-with-effect-ui)   |
| Typed JSX          | Every HTML and SVG tag and custom elements, with the event payloads Effect UI defines per element      | [Write views](docs/views.md#write-views)                         |
| Element work       | `ref`, `onMount`, `draggable`, `dropTarget`, and `apply` for the parts of a headless component         | [Write views](docs/views.md#write-views)                         |
| Routing            | Effect UI's router, with a feature as the shell                                                        | [Routing](docs/tooling.md#routing)                               |
| Server rendering   | Render to HTML, then hydrate the same features in the browser                                          | [Test and render](docs/tooling.md#test-and-render-on-the-server) |
| Devtools           | Effect UI's own devtools, hooked up with one Layer                                                     | [Devtools](docs/tooling.md#devtools)                             |
| Lint rules         | Five rules, shipped for both ESLint and Oxlint                                                         | [Lint](docs/tooling.md#lint)                                     |
| Type checker       | `effect-ui-tsx-check` and its editor plugin: handlers checked per feature, requirements inferred       | [Check types](docs/tooling.md#check-types-through-jsx)           |

The JSX is checked against Effect UI, not React. A misspelt `onClik` and React's `onKeyDown` are type errors, and `className` and `strokeWidth` are errors that name the spelling to use.

A feature is used as a tag. Its props go in, and each event it reports comes back as an `on…` handler:

```tsx
export const FilteredListView: View = ({ state, action }) => (
  <div>
    <FilterField
      key="filter"
      placeholder="Type a fruit"
      onChanged={({ text }) => action.filter(text)}
    />
    <ul>
      {fruit
        .filter((name) => name.toLowerCase().includes(state.filter.toLowerCase()))
        .map((name) => (
          <li key={name}>{name}</li>
        ))}
    </ul>
  </div>
)
```

## Install

Install the package together with Effect and the Effect UI snapshot it is built against:

```sh
pnpm add effect-ui-tsx effect \
  "@effect/ui@https://pkg.pr.new/Effect-TS/ui/@effect/ui@9a74c82"
```

Then point TypeScript's JSX at the package:

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "effect-ui-tsx",
    "strict": true,
    "exactOptionalPropertyTypes": true
  }
}
```

- Effect UI requires `strict` and `exactOptionalPropertyTypes`.
- On TypeScript 6 and earlier, also set `skipLibCheck`. The Effect UI snapshot's own declarations exceed TypeScript's instantiation depth there. TypeScript 7 checks them in full.
- In an application that also uses another JSX runtime, put `/** @jsxImportSource effect-ui-tsx */` at the top of each Effect view instead of setting `jsxImportSource` globally.

To check each handler against its own feature, and infer what views require, add [effect-ui-tsx-check](packages/check/README.md), and in VS Code [the extension](packages/vscode/README.md):

```sh
pnpm add -D @priemskiyyy/effect-ui-tsx-check
pnpm effect-ui-tsx-check
```

## Run the examples

Use Node 24 or later and pnpm 10.

```sh
pnpm install
pnpm dev
```

`pnpm dev` compiles the examples, recompiles them as you edit, and serves the [examples page](examples/index.html) at the address it prints. The same page is [published from `main`](https://priemskiyyy.github.io/effect-ui-tsx/).

| Example                                  | Shows                                                                                           |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [Counter](examples/counter.tsx)          | A whole feature in one file, written without the compiler                                       |
| [Filter field](examples/filter-field/)   | A compiled feature, `set` and `reset`, a prop and an event                                      |
| [Filtered list](examples/filtered-list/) | A parent that passes props to a child and handles its event                                     |
| [Preferences](examples/preferences/)     | A form's named fields and a checkbox                                                            |
| [Todos](examples/todos/)                 | A schema for an array, keyed rows, a function view                                              |
| [Search](examples/search/)               | A command that replaces and cancels requests, a tagged union                                    |
| [Clock](examples/clock/)                 | Subscriptions: a stream that runs while the clock does, and a document key                      |
| [Facts](examples/facts/)                 | A query whose args follow the state, and a page title from the head                             |
| [Panel](examples/panel/)                 | A feature with slots: it owns being open, its parent owns the content                           |
| [Log](examples/log/)                     | Effect UI's message log, read by a feature and shown as a list                                  |
| [Dashboard](examples/dashboard/)         | Every example as a tag inside a panel, a fallback, provided Layers                              |
| [Site](examples/site/)                   | Routing: the shell of the examples page, with links, a catch-all route and a navigation command |

Four applications show the package in an ordinary stack. [apps/react-host](apps/react-host/) is a React app with React Router and Tailwind that embeds features as islands, which is how an existing React codebase would adopt this (`pnpm dev:react`). [apps/tasks](apps/tasks/) is written with features throughout: a task board built with Vite, Tailwind, routing, queries, commands that refresh them, and Effect UI's devtools. Run it with `pnpm dev:app`. [apps/native](apps/native/) is the landing page as a native iOS and Android app, with gestures, springs on the native driver and the keyboard, and e2e tests on the simulator and the emulator. [apps/native-nitro](apps/native-nitro/) runs the same app, unchanged, on [NitroUI](https://github.com/margelo/nitro-ui)'s native views, through [effect-ui-nitro](packages/effect-ui-nitro/), an Effect UI host for NitroUI, and passes the same e2e tests.

## Author a feature

With the compiler, a feature is a module folder. You write a one-line declaration and three files. The compiler finds them by convention, reads what each one exports, and writes the wiring next to them:

```text
filter-field/
  module.ts                               you write: module({ name: "FilterField" })
  model/
    model.ts                              you write: the state and its schemas
  controller/
    filterController.ts                   you write: props, events and actions
    filterController.effect-ui.ts         generated: the controller, bound to the model
  view/
    FilterFieldView.tsx                   you write: the markup
  bindings.effect-ui.ts                   generated: controller() for this model
  module.effect-ui.ts                     generated: FilterField, View and ViewProps
```

| From                        | The compiler takes                                         |
| --------------------------- | ---------------------------------------------------------- |
| `module.ts`                 | The component's name, and which controller and view to use |
| `model/model.ts`            | The exported model, so `controller()` needs no argument    |
| `controller/*Controller.ts` | The exported controller, so `View` needs no type argument  |
| `view/FilterFieldView.tsx`  | The exported view, matched to the declaration's name       |

The generated module is the wiring you would otherwise write in every feature:

```ts
// module.effect-ui.ts, generated
import { component, type View as ViewOf, type ViewProps as ViewPropsOf } from "effect-ui-tsx"
import { filterController as featureController } from "./controller/filterController.effect-ui"
import { FilterFieldView as featureView } from "./view/FilterFieldView"

export { controller } from "./bindings.effect-ui"

export type View = ViewOf<typeof featureController>
export type ViewProps = ViewPropsOf<typeof featureController>

export const FilterField = component({
  name: "FilterField",
  controller: featureController,
  view: featureView,
})
```

Git ignores the generated files, and your code never names them: `./module` resolves to `module.effect-ui.ts`. The four files you write:

```ts
// module.ts
import { module } from "effect-ui-tsx"

module({ name: "FilterField" })
```

```ts
// model/model.ts
import { model } from "effect-ui-tsx"

export const filterModel = model({ text: "" })
```

```ts
// controller/filterController.ts
import { Schema } from "effect"
import { controller } from "../module"

export const filterController = controller()
  .props({ placeholder: Schema.String })
  .events({ changed: { text: Schema.String } })
  .actions(({ set, reset }) => ({
    changeText: set("text").emit("changed", ({ text }) => ({ text })),
    clear: reset("text").emit("changed", ({ text }) => ({ text })),
  }))
```

```tsx
// view/FilterFieldView.tsx
import type { View } from "../module"

export const FilterFieldView: View = ({ state, action, props }) => (
  <label>
    Filter items
    <input
      placeholder={props.placeholder}
      value={state.text}
      onInput={({ value }) => action.changeText(value)}
    />
  </label>
)
```

Consumers import the finished component from the feature's module: `import { FilterField } from "./filter-field/module"`.

The controller and the view import from `../module` too. There, `controller()` is already bound to the feature's model, and `View` is already the view type of this feature.

## The compiler

The compiler reads `module.ts` and writes a `module.effect-ui.ts` next to it, which assembles the feature. TypeScript and the bundler resolve `./module` to that generated file. Generated files are ignored by Git and rebuilt on demand.

```sh
pnpm add -D @priemskiyyy/effect-ui-tsx-compiler
```

Tell TypeScript about the generated files in `tsconfig.json`:

```json
{ "compilerOptions": { "moduleSuffixes": [".effect-ui", ""] } }
```

With Vite, add the plugin. It finds every feature in the project, compiles them before a build and again as you edit, and needs no other setup:

```ts
// vite.config.ts
import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/vite"
import { defineConfig } from "vite"

export default defineConfig({ plugins: [effectUiTsx()] })
```

The [compiler's README](packages/compiler/README.md) covers the esbuild plugin, the command line, how a declaration can name its controller and view, and the diagnostic codes.

The compiler is optional. Everything it writes can be written by hand, as the counter at the top of this page is: `controller(model)` instead of `controller()`, `View<typeof controller>` instead of `View`, and `component({ name, controller, view })` instead of `module({ name })`. The rest of this page writes `controller()`.

A controller also runs without a view or a DOM, which keeps its transitions easy to test:

```ts
const { changeText } = filterController.operations
changeText.update({ text: "" }, { value: "needle" }, { placeholder: "" }) // { text: "needle" }
```

## Documentation

| Page                                                      | Covers                                                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [Feature guide](docs/guide.md)                            | State and messages, props and events, slots, commands, queries, the document head, shared state, subscriptions         |
| [Views and composition](docs/views.md)                    | The JSX mapping, control flow, components as tags, headless and lazy components                                        |
| [Routing, devtools, testing and linting](docs/tooling.md) | The router, Effect UI's devtools, stories and scenes, server rendering and hydration, the lint rules, the type checker |
| [Native views](docs/native.md)                            | Expo setup, the native tags and kit, animation, gestures and the keyboard, testing on Node and the simulator           |
| [Reference](docs/reference.md)                            | What is not covered, the API at a glance, troubleshooting                                                              |
| [The compiler](packages/compiler/README.md)               | The Vite and esbuild plugins, the command line, diagnostics                                                            |
| [The type checker](packages/check/README.md)              | What it infers through JSX, how it reads a view, its limits                                                            |
| [The editor plugin](packages/typescript-plugin/README.md) | The checker's diagnostics and types in the editor, and how to set it up                                                |
| [The VS Code extension](packages/vscode/README.md)        | The editor plugin in VS Code, with nothing to set up                                                                   |
| [effect-ui-nitro](packages/effect-ui-nitro/README.md)     | The native element set on NitroUI's views: what it draws, its device APIs, its status                                  |
| [How the checker works](docs/checker.md)                  | Why JSX loses a view's types, how the checker reads views instead, and what it costs                                   |

## Develop

`pnpm check` runs everything. [CONTRIBUTING.md](CONTRIBUTING.md) describes the layout of the repository, the conventions of its code and how it is tested.

## License

[MIT](LICENSE)
