import { join } from "node:path"
import type ts from "typescript"

/**
 * Whether a project uses effect-ui-tsx with the types effect-ui-tsx-check reads views against: it
 * resolves `effect-ui-tsx/checked` from its own directory.
 */
export function usesEffectUiTsx(
  typescript: typeof ts,
  project: Pick<ts.server.Project, "getCompilerOptions" | "getCurrentDirectory">,
) {
  const resolved = typescript.resolveModuleName(
    "effect-ui-tsx/checked",
    join(project.getCurrentDirectory(), "index.ts"),
    project.getCompilerOptions(),
    typescript.sys,
  )
  return resolved.resolvedModule !== undefined
}
