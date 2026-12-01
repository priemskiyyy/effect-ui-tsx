# @priemskiyyy/effect-ui-tsx-typescript-plugin

The editor half of [effect-ui-tsx-check](../check/README.md). A TypeScript language service plugin that reads each file of the project the way the checker does, so the editor reports each problem where the CLI reports it, and shows the types the checker infers through JSX.

In VS Code, [the extension](../vscode/README.md) brings it, with nothing to set up. For another editor that runs tsserver, or to set it up per project:

```sh
pnpm add -D @priemskiyyy/effect-ui-tsx-check @priemskiyyy/effect-ui-tsx-typescript-plugin
```

```json
{
  "compilerOptions": {
    "plugins": [{ "name": "@priemskiyyy/effect-ui-tsx-typescript-plugin" }]
  }
}
```

tsserver loads a plugin from beside the TypeScript it runs, so the editor has to run the project's TypeScript instead of its own. In VS Code, run **TypeScript: Select TypeScript Version** and pick **Use Workspace Version**, or commit the choice:

```json
// .vscode/settings.json
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true
}
```

## What the editor shows

- **Each diagnostic of effect-ui-tsx-check, at the same line and column.** Another feature's action passed to a handler, and a Layer nobody provides, named where the root is mounted.
- **The checked types on hover.** A component's requirements as they are inferred through its JSX, such as `Component<"Page", …, SearchCatalog, …>`, and a view's actions as its own feature's.
- **The rest of TypeScript in views.** Completion, go to definition, references and rename work in the text of each view, and a misspelled event still suggests `onClick`. A view is formatted as it was written.

## How it works

It is built on [Volar](https://volarjs.dev), as the plugins of Vue and Svelte are. Each file of the project is read as the checker's translation of it. The translation keeps each line where it was, and records where each piece of it came from:

- **Diagnostics are moved by the checker's own mapping**, the one the CLI uses, so the two never disagree. A problem in code the checker wrote, such as the call that replaces an element, is shown at the tag it came from.
- **Every other feature works in the text the translation copied**, position for position.
- **A file with nothing to translate is read as it is**, with every feature.
- **Only a project that uses effect-ui-tsx is read**: one that finds `effect-ui-tsx/checked`, from effect-ui-tsx 0.2. Any other is left to TypeScript, so an extension can load the plugin for every project. Loaded twice, from a tsconfig and an extension, it reads each file once.

## Limits

- **It runs in TypeScript 6's tsserver**, the version this repository tests it with. TypeScript 7's native language server has no plugins yet.
- **A view that does not parse while it is edited keeps its JSX** until it parses again. Its imports are still read as checked, so the files that use it keep their types.
- The checker's own limits apply. See [its README](../check/README.md#limits).
