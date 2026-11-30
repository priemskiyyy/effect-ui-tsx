import parser from "@typescript-eslint/parser"
import plugin from "eslint-plugin-effect-ui-tsx"

export default [
  {
    ignores: ["**/*.effect-ui.ts", "coverage/**", ".cache/**", "**/dist/**", "**/node_modules/**"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "effect-ui-tsx": plugin },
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
  },
]
