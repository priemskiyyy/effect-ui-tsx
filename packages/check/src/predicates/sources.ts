import type { Predicate } from "effect"
import type ts from "typescript"

const pragma = /@jsxImportSource\s+(\S+)/

/**
 * Whether a file's JSX is effect-ui-tsx's: it is a TSX file whose own `@jsxImportSource` pragma
 * names effect-ui-tsx, or which names none in a project whose `jsxImportSource` does.
 */
export function usesEffectUiJsx(fileName: string, text: string, options: ts.CompilerOptions) {
  return (
    fileName.endsWith(".tsx") &&
    (pragma.exec(text)?.[1] ?? options.jsxImportSource) === "effect-ui-tsx"
  )
}

/**
 * A file whose change can change what checking the project finds: a TypeScript or JavaScript file,
 * or a JSON file such as the tsconfig, outside node_modules.
 */
export const isWatched: Predicate.Predicate<string> = (fileName) =>
  /\.([cm]?[jt]sx?|json)$/.test(fileName) && !/(^|[\\/])node_modules[\\/]/.test(fileName)

/**
 * A file of the project's own, which the checker reads translated: TypeScript source outside
 * node_modules. A declaration file, such as a published library's, keeps the types it was built
 * with.
 */
export const isProjectSource: Predicate.Predicate<string> = (fileName) =>
  /\.[cm]?tsx?$/.test(fileName) &&
  !/\.d\.([cm]?ts|[^./]+\.ts)$/.test(fileName) &&
  !/[\\/]node_modules[\\/]/.test(fileName)
