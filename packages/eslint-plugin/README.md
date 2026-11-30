# eslint-plugin-effect-ui-tsx

ESLint rules for [effect-ui-tsx](https://github.com/priemskiyyy/effect-ui-tsx) features. The same rules ship for Oxlint as [oxlint-plugin-effect-ui-tsx](https://github.com/priemskiyyy/effect-ui-tsx/tree/main/packages/oxlint-plugin).

```sh
pnpm add -D eslint-plugin-effect-ui-tsx
```

The rules read TypeScript syntax, so lint with a TypeScript parser such as `@typescript-eslint/parser`.

```ts
// eslint.config.ts
import parser from "@typescript-eslint/parser"
import effectUiTsx from "eslint-plugin-effect-ui-tsx"

export default [
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "effect-ui-tsx": effectUiTsx },
    rules: {
      "effect-ui-tsx/no-generated-imports": "error",
      "effect-ui-tsx/type-only-view-import": "error",
      "effect-ui-tsx/valid-module-declaration": "error",
      "effect-ui-tsx/type-only-controller-import": "error",
      "effect-ui-tsx/valid-component-declaration": "error",
    },
  },
]
```

| Rule                          | Reports                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `no-generated-imports`        | An import of a generated `.effect-ui` file instead of the feature's `./module`                  |
| `type-only-view-import`       | `View` imported from a feature module as a value instead of a type                              |
| `valid-module-declaration`    | A `module()` call without a literal PascalCase `name`, or with anything but local named imports |
| `type-only-controller-import` | A controller imported as a value by a file that only uses it in `View<typeof …>` or `ViewProps` |
| `valid-component-declaration` | A `component()` call without an object literal carrying a literal PascalCase `name`             |
