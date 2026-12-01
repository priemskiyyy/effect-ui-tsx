# Changelog

## 0.1.2

- **`--watch` ends each check as `tsc --watch` does**, with "Found 2 errors. Watching for file changes." It said "Found 2 errors in 2 files.", which VS Code's `$tsc-watch` problem matcher does not read as the end of a check.
- **Pretty output is tsc's own**: an empty line after each error, and tsc's summary, such as "Found 2 errors in the same file, starting at: src/page.tsx:12", with a table of the files when there are several. Plain output ends with the same summary line.
- **`summary` takes the format options**, to name where the errors are. Without them it names them from the current directory, in plain text.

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
