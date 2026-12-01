# Changelog

## 0.1.1

- **`translate` reports the namespace** its translation imports the checked JSX types as, so that an editor can show a type as the view's author knows it.

## 0.1.0

The first release.

- **Each handler is checked against its own feature's message.** Another feature's action passed to a handler is an error.
- **Every JSX check stays**, with its hints, and `@ts-expect-error` applies as in the TSX.
- **Requirements can be inferred** with `requirements: "inferred"`: through function views, nested features, and content passed in a slot, as children, in a fallback or in a headless view. A Layer nobody provides is an error where the application runs, naming each service.
- **A generic function view** infers its type parameters, or takes them written out, and a key is checked apart from the props.
- **It checks with the project's TypeScript 7** through its API, or with its own TypeScript 6. `--typescript` names another package.
- **`--watch`** checks again as files change, and prints what `tsc --watch` prints.
- **`checkProject`, `checkProjectEffect`, `watchProject` and `translate`** check, watch and translate from a script.
