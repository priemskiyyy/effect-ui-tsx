import type { Predicate } from "effect"

/**
 * The text of a `module.ts` that declares a feature, as opposed to any other file of that name:
 * it imports `module` from the package, under that name or an alias.
 */
export const isFeatureDeclaration: Predicate.Predicate<string> = (text) =>
  /import\s*\{[^}]*\bmodule\b[^}]*\}\s*from\s*["']effect-ui-tsx["']/.test(text)
