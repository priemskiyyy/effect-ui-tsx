import { globSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { declarationFile } from "src/feature/layout"
import { isFeatureDeclaration } from "src/predicates/sources"

/**
 * The feature folders below a directory: each one holds a `module.ts` that declares a feature.
 * Dependencies, build output and hidden folders are not searched.
 */
export function discoverFeatures(root: string): string[] {
  return globSync("**/" + declarationFile, {
    cwd: root,
    exclude: ["**/node_modules/**", "**/dist/**", "**/.*/**"],
  })
    .filter((file) => isFeatureDeclaration(readFileSync(join(root, file), "utf8")))
    .map((file) => dirname(join(root, file)))
    .sort()
}
