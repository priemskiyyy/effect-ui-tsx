import type { Predicate } from "effect"
import type ts from "typescript"

const pragma = /@jsxImportSource\s+(\S+)/

/** The JSX sources of effect-ui-tsx: one for HTML, and one for Effect UI's native element set. */
export type JsxSource = "effect-ui-tsx" | "effect-ui-tsx/native"

const isJsxSource = (source: string | undefined): source is JsxSource =>
  source === "effect-ui-tsx" || source === "effect-ui-tsx/native"

/**
 * Which of effect-ui-tsx's JSX a file is written in, if any: a TSX file's own `@jsxImportSource`
 * pragma, or, without one, the project's `jsxImportSource`.
 */
export function jsxSourceOf(
  fileName: string,
  text: string,
  options: ts.CompilerOptions,
): JsxSource | undefined {
  if (!fileName.endsWith(".tsx")) {
    return undefined
  }
  const source = pragma.exec(text)?.[1] ?? options.jsxImportSource
  return isJsxSource(source) ? source : undefined
}

/** Whether a file's JSX is effect-ui-tsx's, for HTML or for native views. */
export function usesEffectUiJsx(fileName: string, text: string, options: ts.CompilerOptions) {
  return jsxSourceOf(fileName, text, options) !== undefined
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
