import { rules, type LintPlugin } from "@priemskiyyy/effect-ui-tsx-lint-rules"

const plugin: LintPlugin = {
  meta: { name: "eslint-plugin-effect-ui-tsx", version: "0.1.0" },
  rules,
}

export default plugin
