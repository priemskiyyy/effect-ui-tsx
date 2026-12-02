# How effect-ui-tsx-check works

TypeScript gives every JSX element one type. Effect UI's builder gives each child the type of what it sends and what it requires, so in builder code TypeScript checks a handler against its own feature's message and infers the services a view needs. In JSX, neither can reach the feature. This document describes how [effect-ui-tsx-check](../packages/check/README.md) closes that gap, and what it costs.

## The problem

```tsx
const EditorView: View<typeof editor> = ({ action }) => (
  <div>
    <button onClick={counterAction.increment}>Save</button>
    <Search key="search" />
  </div>
)
```

To TypeScript, `<button>` and `<div>` are both `JSX.Element`, whatever their props and children. That type cannot depend on the element, so:

- **A message cannot flow down.** A handler is checked against every feature's actions at once. Passing another feature's action, as above, compiles, and fails only when it is dispatched.
- **Requirements cannot flow up.** What `Search` requires is lost at its tag, so the feature cannot require it in turn. Without the checker, effect-ui-tsx stays sound by being strict: a tag takes only a component whose Layers are provided, with `Component.provide`, or declared on the feature with `.components()`.

## Reading JSX as builder calls

The checker does what `vue-tsc` and `svelte-check` do for their templates. It translates each view into TypeScript that TypeScript can check, checks the project with TypeScript itself, and moves each diagnostic back to the place it was written. The view above reads as:

```ts
const EditorView = __jsx.view<View<typeof editor>>()(({ action }, __context) =>
  __jsx.el(
    __context,
    "div",
    {},
    __jsx.el(__context, "button", { onClick: counterAction.increment }, "Save"),
    __jsx.tag(__context, Search)({ ...__jsx.key("search") }),
  ),
)
```

The functions exist only as types, in `effect-ui-tsx/checked/jsx-runtime`. Nothing of the translation runs, and the application's code is not changed.

- **The context carries the feature's message.** A feature's view receives `__context`, whose type is the message of its own controller. Each element is checked against it, so a handler that returns another feature's action is a type error at the handler.
- **Each call returns a `Node<R>`**, which carries what everything inside it requires. A tag adds what its component requires, and an element or a fragment joins what its children require.
- **The annotation becomes a type argument.** `view<View<typeof editor>>()` checks the view against its annotation and keeps what it returns, so its requirements are not widened away.
- **Imports read the checked types.** Each import of `effect-ui-tsx` is read as `effect-ui-tsx/checked`, where `component` adds what its view requires to the component's own requirements. A feature's requirements then reach its parent, and so on up to the root.
- **A component is called with its props**: `tag(context, Search)({ … })`. A generic function view then infers its type parameters as a call does, and `<List<string> />` keeps its type arguments. A key is checked apart from the props, since it is Effect UI's and not the component's.

### Keeping each line where it was

A translation keeps every line of the file on its line, so `// @ts-expect-error` and `{/* @ts-expect-error */}` apply as they do in the `.tsx`. A test translates every view in this repository and checks each copied piece of it. The translation records where each piece came from: a range copied from the view maps back position for position, and code the checker wrote, such as the call that replaces an element, maps to the tag it came from. Diagnostics, the CLI's and the editor's alike, are moved with that one mapping.

## Native views

A file whose JSX is `effect-ui-tsx/native`, by its project or its pragma, is translated the same way, into calls of `effect-ui-tsx/native/checked/jsx-runtime`. Its tags are the native element set's: a `view` or a `scroll` takes no bare text, and an `input` no children. The kit's tags, such as `<Pressable>`, carry a slot for the message of the feature they are used in, so their handlers are checked against it as an element's are, and their children's requirements count as a view's do. A function view keeps its own types, so this is what the kit adds over one.

## Inferring requirements

By default, a tag still takes only a provided component, and the checker adds the message checks alone. A project that declares it infers requirements:

```ts
declare module "effect-ui-tsx" {
  interface Register {
    requirements: "inferred"
  }
}
```

A tag then takes any component, and what the component requires joins its view's requirements. Content passed to a component counts too: what a slot, children, a fallback or a headless view requires is the passing view's, as it renders there. The root's requirements are then the whole application's, and Effect runs only an effect that requires nothing, so a Layer nobody provides is an error where the application runs, naming each service:

```
main.ts(19,3): error TS2379: Argument of type 'Effect<never, never, AddTask | CompleteTask | GetTask | ListTasks | RemoveTask | SaveTask>' is not assignable to parameter of type 'Effect<never, never, never>'
```

That is the [task board](../apps/tasks/) with the tasks API left out of `main.ts`. `tsc` passes it.

This changes only what the types allow, never what runs. Effect UI runs a component with the services of whoever mounts its root, and a test shows it with a component that is shown without its Layers. The checker lets the types say what the runtime already does. TypeScript alone cannot follow requirements through JSX, so a project declares `requirements: "inferred"` only where the checker checks it.

## Which TypeScript checks

The TypeScript that checks a project is an `Engine`, a service the checker is given:

- **TypeScript 7**, when the project has it, runs through its API in a process of its own. The checker serves each file it asks for, translated. It checks Effect UI's declarations in full, without `skipLibCheck`, and is faster: on this repository's fixtures it takes a third of the time TypeScript 6 takes, and on the whole repository a little less, while checking more.
- **TypeScript 6**, the checker's own, checks any other project through a compiler host that reads the translations.

Both give the same diagnostics, and every project test runs on both.

## What it costs

Checking a view against its own feature's message costs more than checking it against one type for every feature. `pnpm stress:check` generates a project that infers requirements: 200 features in a chain, each with a service of its own, a view nested 12 deep that shows the next, and a view of 300 rows. On an Apple M-series laptop:

| Check                          | Time  |
| ------------------------------ | ----- |
| `tsc`, TypeScript 7            | 0.4 s |
| The checker, with TypeScript 7 | 1.8 s |
| The checker, with TypeScript 6 | 5.8 s |

The time grows with the number of elements, about a third of a millisecond each with TypeScript 7, and translating takes a few percent of it. Most of it is each element's props, worked out for each feature's message, so whatever depends on the tag alone, such as the names of its events, is worked out once for each tag.

Nesting does not reach TypeScript's limits: views nested 50 deep check, and with the deepest feature's Layer left out, the checker names its service at the root, 200 features up.

In the editor, TypeScript 6's tsserver checks a view of the same project again in under 200 ms after an edit, and the view of 300 rows in about 650 ms.

## In the editor

The [TypeScript plugin](../packages/typescript-plugin/README.md) is built on [Volar](https://volarjs.dev), as the plugins of Vue and Svelte are. tsserver reads each file as its translation. Diagnostics are moved by the checker's mapping, so the editor and the CLI never disagree. Completion, hover, navigation and rename work in the text the translation copied, and a view is formatted as it was written. The [VS Code extension](../packages/vscode/README.md) brings the plugin to VS Code's own TypeScript, so a project needs no setup.

TypeScript 7's native language server has no plugins yet, so the editor runs TypeScript 6's tsserver.

## How it is tested

- Every view in the repository is translated, and each copied piece must stay on its line.
- Fixture projects are checked in both modes and on both engines: each mistake reported where it was written, and every rule of JSX still applied.
- A real tsserver must report the CLI's diagnostics, show the inferred requirements on hover, complete, format, and recover from a view that stops parsing. Another loads the plugin from the packaged extension, as VS Code does.
- After each release, `pnpm verify:release` installs the published packages from npm into a fresh project, where `tsc` passes a view that the checker must report.
- This repository and the task board check themselves with the checker on TypeScript 6 and 7.

Coverage of every package is 100%.

## Limits

- **An element annotated as `JSX.Element` or `JSX.Child` requires nothing**, as without the checker. A component in it is provided first.
- **The editor needs TypeScript 6's tsserver** until TypeScript 7's language server takes plugins.
- **A view that does not parse keeps its JSX** while it is edited. Its imports are still read as checked, so the files that use it keep their types.

If TypeScript let an element's type depend on its tag, props and children, it could check all of this itself, and the translation would be unnecessary.
