import { defineConfig } from "oxlint"

export default defineConfig({
  jsPlugins: [
    {
      name: "effect-ui-tsx",
      specifier: "oxlint-plugin-effect-ui-tsx",
    },
  ],
  ignorePatterns: ["**/*.effect-ui.ts", "coverage/**", ".cache/**", "**/dist/**", "**/.idea/**"],
  rules: {
    "no-void": "error",
    // Every branch and loop body is a block, even a single return.
    curly: ["error", "all"],
    "effect-ui-tsx/no-generated-imports": "error",
    "effect-ui-tsx/type-only-view-import": "error",
    "effect-ui-tsx/valid-module-declaration": "error",
    "effect-ui-tsx/type-only-controller-import": "error",
    "effect-ui-tsx/valid-component-declaration": "error",
  },
})
