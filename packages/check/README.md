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
- **Requirements can be inferred.** A project that declares it lets a tag take a component whose Layers are not provided yet. What the component requires then becomes its feature's requirement, through function views and nested features, and a Layer nobody provides is an error where the root is mounted, naming the service. `.components()` is no longer needed.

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

| How           | Use                                                       |
| ------------- | --------------------------------------------------------- |
| Once          | `effect-ui-tsx-check`, or `effect-ui-tsx-check -p <path>` |
| In CI         | The same: it exits with 1 when it finds an error          |
| From a script | `checkProject(path)`, or `checkProjectEffect(path)`       |
| In the editor | [The TypeScript plugin](../typescript-plugin/README.md)   |

It reads the tsconfig as `tsc -p` does, checks every file in it, and prints diagnostics as `tsc` does, `--pretty` in a terminal. It runs TypeScript 6, which needs `skipLibCheck` for Effect UI's declarations, as with `tsc` 6. A project that references others is read from their sources. Run it on each referenced project's own tsconfig instead of a solution-style one.

`translate(fileName, text, compilerOptions)` returns the translation and where each piece of it came from. `@priemskiyyy/effect-ui-tsx-check/translate` exports it on its own, with `toSource`, for an editor plugin or a script.

## In the editor

[@priemskiyyy/effect-ui-tsx-typescript-plugin](../typescript-plugin/README.md) reads the project the same way in TypeScript's language service. The editor shows each diagnostic where the CLI reports it, and the checked types on hover.

## How it reads a view

Each element becomes a call of a function that exists only as a type, in `effect-ui-tsx/checked/jsx-runtime`:

| JSX                                            | What the checker reads                                        |
| ---------------------------------------------- | ------------------------------------------------------------- |
| `<button onClick={action.save}>Save</button>`  | `el(context, "button", { onClick: action.save }, "Save")`     |
| `<my-element tone="warm" />`                   | `custom(context, "my-element", { tone: "warm" })`             |
| `<Search key="search" />`, `<Note text="…" />` | `tag(context, Search, { key: "search" })`                     |
| `<>…</>`                                       | `fragment(context, …)`                                        |
| `{(host) => host.em("…")}`                     | `build(context, (host) => host.em("…"))`                      |
| `const V: View<typeof c> = ({ state }) => …`   | `const V = view<View<typeof c>>()(({ state }, context) => …)` |

Each call returns a `Node` that carries what everything inside it requires, and a feature's view receives the context its handlers are checked against. Each import of `effect-ui-tsx`, in every file of the project, is read as an import of `effect-ui-tsx/checked`, where `component` adds what its view requires to the component's own requirements.

A translation keeps every line where it was, so `// @ts-expect-error` and `{/* @ts-expect-error */}` apply as they do in the `.tsx` file.

## Limits

- **Content passed as a prop**, such as a slot, a fallback or a headless view, needs nothing: it renders with the host of the view that passes it, so a component in it is provided first. An annotation such as `JSX.Element` or `JSX.Child` means the same.
- **A generic function view** used as a tag is checked with its type parameters at their constraints. Explicit type arguments, as in `<List<string> />`, are left out.
