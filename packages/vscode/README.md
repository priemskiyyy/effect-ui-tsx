# effect-ui-tsx for VS Code

Shows what [effect-ui-tsx-check](https://github.com/priemskiyyy/effect-ui-tsx/tree/main/packages/check#readme) reports, as you type. It brings the [TypeScript plugin](https://github.com/priemskiyyy/effect-ui-tsx/tree/main/packages/typescript-plugin#readme) to VS Code's own TypeScript, so there is nothing to set up: no `plugins` in the tsconfig, and no choice of TypeScript version.

- **Each handler is checked against its own feature's message.** Another feature's action passed to a handler is an error where it is written.
- **What a view requires is inferred through its JSX.** Hover over a component to see its requirements, such as `Component<"Page", …, SearchCatalog, …>`. With `requirements: "inferred"`, a Layer nobody provides is an error where the root is mounted, naming the service.
- **The rest of TypeScript works in views**: completion, go to definition, references, rename, and formatting.

It reads only a project that uses effect-ui-tsx 0.2 or later, which has the types the checker reads views against. Any other project is left as it is.

It runs in TypeScript's tsserver, which VS Code uses unless TypeScript 7's native preview is turned on. The native language server has no plugins yet. It needs VS Code 1.114 or later, the first to bring TypeScript 6, which the plugin is tested with.
