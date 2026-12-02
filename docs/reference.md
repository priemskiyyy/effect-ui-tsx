# Reference

Limits, the API at a glance, and troubleshooting. Back to the [README](../README.md).

## What is not covered yet

- **Writing a headless component.** A feature always has a view. A component with parts instead is written with `Html.component`, and used from a feature as a tag.
- **The terminal host.** A feature is an HTML component, or a native one with [`effect-ui-tsx/native`](native.md). Effect UI's terminal host is not supported.
- **Untested:** the virtual list, the image helpers, what a canvas paints, and the file picker when it runs. happy-dom cannot exercise them. Drag and drop is checked by hand in [apps/tasks](../apps/tasks/), not by a test.

Result messages such as `found` and `failed` in the search example are ordinary actions, so a view can also send them.

## API

| Export                                   | From                                          | Purpose                                                                                                  |
| ---------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `model(initial, fields?)`                | `effect-ui-tsx`                               | A feature's state and its schemas                                                                        |
| `controller(model)…actions(configure)`   | `effect-ui-tsx`                               | The feature's props, events and messages                                                                 |
| `component({ name, controller, view })`  | `effect-ui-tsx`                               | The Effect UI component                                                                                  |
| `module({ name })`                       | `effect-ui-tsx`                               | A feature's declaration, read by the compiler                                                            |
| `compileFeature(directory)`              | `@priemskiyyy/effect-ui-tsx-compiler`         | Compiles one feature. `compileFeatureEffect` is the Effect                                               |
| `effectUiTsx()`                          | `@priemskiyyy/effect-ui-tsx-compiler/vite`    | The Vite plugin                                                                                          |
| `effectUiTsx()`                          | `@priemskiyyy/effect-ui-tsx-compiler/esbuild` | The esbuild plugin                                                                                       |
| `View<typeof controller>`                | `effect-ui-tsx`                               | The type of the feature's view                                                                           |
| `ViewProps<typeof controller>`           | `effect-ui-tsx`                               | The view's `{ state, action, props, slots, queries, components, reads }`                                 |
| `Mountable<Props, Events>`               | `effect-ui-tsx`                               | Any component that needs no Layer, for code that mounts components it does not know                      |
| `Model`, `Controller`, `Operation`       | `effect-ui-tsx`                               | The types of the values above                                                                            |
| `JSX`                                    | `effect-ui-tsx/jsx-runtime`                   | The element, child and per-tag prop types                                                                |
| `Register`                               | `effect-ui-tsx`                               | Project settings, such as `requirements: "inferred"` for the type checker                                |
| `checkProject(tsconfig, { typescript })` | `@priemskiyyy/effect-ui-tsx-check`            | Checks a project, inferring through JSX. `checkProjectEffect` needs an `Engine`, which `engineFor` finds |
| `watchProject(tsconfig)`                 | `@priemskiyyy/effect-ui-tsx-check`            | A stream of checks, one each time a file changes, as `--watch` prints them                               |

Every export carries a doc comment, so an editor shows the same on hover.

## Troubleshooting

| Message                                                                | Cause                                                                                                       |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Module '"../module"' has no exported member 'controller'` or `'View'` | The feature is not compiled yet. Run the compiler, or its watcher                                           |
| `Refusing to overwrite …effect-ui.ts`                                  | A file with a generated name was written by hand. Rename or delete it                                       |
| `TS2589` inside `@effect/ui`'s declarations                            | TypeScript 6 or earlier without `skipLibCheck`                                                              |
| `This JSX tag requires the module path 'react/jsx-runtime'`            | `jsxImportSource` is not set, or the file needs the `@jsxImportSource` comment                              |
| `Property 'onKeyDown' does not exist … Did you mean 'onKeydown'?`      | Events use Effect UI's names: `onKeydown`, `onDblclick`, `onInput`                                          |
| `… is not assignable to type '"A command must resolve to one of …"'`   | A command returns a message whose tag or payload the controller does not declare                            |
| `… is not assignable to type '"This action name is reserved by …"'`    | The action is named like a member of Effect UI's message table, such as `match`                             |
| `Provide an Effect schema for field "x"`                               | `model` infers strings, numbers and booleans only. Pass schemas as the second argument                      |
| `An Effect UI view requires one root node`                             | The view returned a fragment, an array or nothing                                                           |
| `… is not assignable to type 'never'` where a root is mounted          | With inferred requirements, a component it shows needs a Layer nobody provides                              |
| `has no files of its own` from `effect-ui-tsx-check`                   | A solution-style tsconfig. Check each project it references instead                                         |
| The editor does not show what `effect-ui-tsx-check` reports            | Install the VS Code extension, or select the workspace TypeScript, which loads the plugin from the tsconfig |
| `Cannot find <package>` from `effect-ui-tsx-check --typescript`        | The package named is not installed where the project can find it                                            |
| `did not answer as effect-ui-tsx-check expects`                        | The project's TypeScript 7 is newer than the checker knows. Update effect-ui-tsx-check                      |
