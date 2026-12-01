# @priemskiyyy/effect-ui-tsx-check

A type checker for [effect-ui-tsx](https://github.com/priemskiyyy/effect-ui-tsx) projects, in the way `vue-tsc` and `svelte-check` are for theirs. It runs `tsc -p` with each view read the way TypeScript reads Effect UI builder code, so what a view sends and what it requires are inferred through its JSX.

```sh
pnpm add -D @priemskiyyy/effect-ui-tsx-check
pnpm effect-ui-tsx-check -p tsconfig.json
```

TypeScript gives every JSX element one type, so a view's message type and the services the components in it require cannot reach the feature through JSX. The checker translates each element into a call that carries both, checks the result, and reports each problem at its place in the `.tsx` file.

## What it adds

- **Each handler returns its own feature's message.** Another feature's action, passed in by mistake, is an error. Without the checker every action is an `ActionMessage`, and it compiles.
- **Every JSX check stays**, with its hints: a misspelled event still suggests `onClick`, and `className` still says to write `class`.
- **Requirements can be inferred.** A project that declares it lets a tag take a component whose Layers are not provided yet. What the component requires then becomes its feature's requirement, through function views, nested features, and content passed to a component in a slot, as children, in a fallback or in a headless view. A Layer nobody provides is an error where the root is mounted, naming the service. `.components()` is no longer needed.
- **A generic function view infers its type parameters** from its props, as a call does, or takes them written out: `<List<string> items={names} />`.

```ts
// register.ts
declare module "effect-ui-tsx" {
  interface Register {
    requirements: "inferred"
  }
}

export {}
```

```text
main.ts(12,16): error TS2379: Argument of type 'Effect<never, never, SearchCatalog>' is not assignable to parameter of type 'Effect<never, never, never>'.
  Type 'SearchCatalog' is not assignable to type 'never'.
```

TypeScript alone cannot follow requirements through JSX, so declare `requirements: "inferred"` only in a project that is checked with `effect-ui-tsx-check`. Without it, a tag takes only a provided component, as without the checker, and the checker adds the message checks alone.

## Run it

| How            | Use                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Once           | `effect-ui-tsx-check`, or `effect-ui-tsx-check -p <path>`                                                |
| In CI          | The same: it exits with 1 when it finds an error                                                         |
| While you work | `effect-ui-tsx-check --watch`, which checks again as files change                                        |
| From a script  | `checkProject(path)`, or `checkProjectEffect(path)` with `engineFor(path)`                               |
| In the editor  | [The VS Code extension](../vscode/README.md), or [the TypeScript plugin](../typescript-plugin/README.md) |

It reads the tsconfig as `tsc -p` does, checks every file in it, and prints diagnostics as `tsc` does, `--pretty` in a terminal. A project that references others is read from their sources. Run it on each referenced project's own tsconfig instead of a solution-style one.

`--watch` checks again whenever a file under the tsconfig's directory changes, and prints what `tsc --watch` prints. In VS Code, a task with the `$tsc-watch` problem matcher then lists every error in the Problems panel:

```json
// .vscode/tasks.json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "effect-ui-tsx-check",
      "type": "shell",
      "command": "pnpm effect-ui-tsx-check --watch",
      "isBackground": true,
      "problemMatcher": "$tsc-watch"
    }
  ]
}
```

### Which TypeScript checks

The project's own TypeScript, when it is TypeScript 7 or later: the checker runs it through its API, in a process of its own, and gives it each file translated. It is several times faster, and it checks Effect UI's declarations in full. A project on an older TypeScript, or with none, is checked with the checker's own TypeScript 6, which needs `skipLibCheck` for Effect UI's declarations, as `tsc` 6 does.

TypeScript 7's API is not stable yet. A later version whose API answers otherwise is an error that says so, and updating the checker fixes it.

`--typescript <package>` names another package, found from the project, such as TypeScript 7 installed under an alias: `effect-ui-tsx-check --typescript typescript-7`. `checkProject(path, { typescript })` takes the same. A package that is named and cannot be found is an error.

`translate(fileName, text, compilerOptions)` returns the translation and where each piece of it came from. `@priemskiyyy/effect-ui-tsx-check/translate` exports it on its own, with `toSource`, for an editor plugin or a script.

## In the editor

[The VS Code extension](../vscode/README.md) needs no setup. [@priemskiyyy/effect-ui-tsx-typescript-plugin](../typescript-plugin/README.md), which it brings, reads the project the same way in TypeScript's language service, for any editor that runs tsserver. The editor shows each diagnostic where the CLI reports it, and the checked types on hover.

## How it reads a view

[How the checker works](../../docs/checker.md) explains the design in depth.

Each element becomes a call of a function that exists only as a type, in `effect-ui-tsx/checked/jsx-runtime`:

| JSX                                            | What the checker reads                                        |
| ---------------------------------------------- | ------------------------------------------------------------- |
| `<button onClick={action.save}>Save</button>`  | `el(context, "button", { onClick: action.save }, "Save")`     |
| `<my-element tone="warm" />`                   | `custom(context, "my-element", { tone: "warm" })`             |
| `<Search key="search" />`, `<Note text="…" />` | `tag(context, Search)({ ...key("search") })`                  |
| `<List<string> items={names} />`               | `tag(context, List<string>)({ items: names })`                |
| `<>…</>`                                       | `fragment(context, …)`                                        |
| `{(host) => host.em("…")}`                     | `build(context, (host) => host.em("…"))`                      |
| `const V: View<typeof c> = ({ state }) => …`   | `const V = view<View<typeof c>>()(({ state }, context) => …)` |

Each call returns a `Node` that carries what everything inside it requires, and a feature's view receives the context its handlers are checked against. A component or a function view is called with its props, so a generic one infers its type parameters, and its key is checked apart from them. Each import of `effect-ui-tsx`, in every file of the project, is read as an import of `effect-ui-tsx/checked`, where `component` adds what its view requires to the component's own requirements.

A translation keeps every line where it was, so `// @ts-expect-error` and `{/* @ts-expect-error */}` apply as they do in the `.tsx` file.

## Limits

- **An element annotated as `JSX.Element` or `JSX.Child` needs nothing**, as without the checker: a component in it is provided first. A function view whose props are typed that way takes only such content.
- **Without inferred requirements, content passed to a component needs nothing**, as any tag does in that mode.
