# oxlint-plugin-effect-ui-tsx

Oxlint rules for [effect-ui-tsx](https://github.com/priemskiyyy/effect-ui-tsx) features. The same rules ship for ESLint as [eslint-plugin-effect-ui-tsx](https://github.com/priemskiyyy/effect-ui-tsx/tree/main/packages/eslint-plugin).

```sh
pnpm add -D oxlint-plugin-effect-ui-tsx
```

```ts
// oxlint.config.ts
import { defineConfig } from "oxlint"

export default defineConfig({
  jsPlugins: [{ name: "effect-ui-tsx", specifier: "oxlint-plugin-effect-ui-tsx" }],
  rules: {
    "effect-ui-tsx/no-generated-imports": "error",
    "effect-ui-tsx/type-only-view-import": "error",
    "effect-ui-tsx/valid-module-declaration": "error",
    "effect-ui-tsx/type-only-controller-import": "error",
    "effect-ui-tsx/valid-component-declaration": "error",
  },
})
```

| Rule                          | Reports                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `no-generated-imports`        | An import of a generated `.effect-ui` file instead of the feature's `./module`                  |
| `type-only-view-import`       | `View` imported from a feature module as a value instead of a type                              |
| `valid-module-declaration`    | A `module()` call without a literal PascalCase `name`, or with anything but local named imports |
| `type-only-controller-import` | A controller imported as a value by a file that only uses it in `View<typeof …>` or `ViewProps` |
| `valid-component-declaration` | A `component()` call without an object literal carrying a literal PascalCase `name`             |
