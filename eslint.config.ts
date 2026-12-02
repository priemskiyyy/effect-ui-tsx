import parser from "@typescript-eslint/parser"
import plugin from "eslint-plugin-effect-ui-tsx"

// Match with if statements that return early, and end an exhaustive match with assertUnreachable.
const matching = [
  {
    selector: "SwitchStatement",
    message: "Match with if statements that return early, and end with assertUnreachable.",
  },
  {
    selector: "IfStatement[alternate]",
    message: "Return early instead of writing an else branch.",
  },
]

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
      "no-restricted-syntax": ["error", ...matching],
      // Every branch and loop body is a block, even a single return.
      curly: ["error", "all"],
      // An assignment says it is one: `if (x === undefined) { x = … }`, never `x ??= …`.
      "logical-assignment-operators": ["error", "never"],
      "effect-ui-tsx/no-generated-imports": "error",
      "effect-ui-tsx/type-only-view-import": "error",
      "effect-ui-tsx/valid-module-declaration": "error",
      "effect-ui-tsx/type-only-controller-import": "error",
      "effect-ui-tsx/valid-component-declaration": "error",
    },
  },
  {
    // Fixtures are views as users write them, with every kind of control flow.
    files: ["tests/fixtures/**"],
    rules: { "no-restricted-syntax": "off" },
  },
]
