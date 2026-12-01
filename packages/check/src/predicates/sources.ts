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

// What the checker reads each of the package's entry points as.
const checked: Readonly<Record<string, string>> = {
  "effect-ui-tsx": "effect-ui-tsx/checked",
  "effect-ui-tsx/jsx-runtime": "effect-ui-tsx/checked/jsx-runtime",
  "effect-ui-tsx/jsx-dev-runtime": "effect-ui-tsx/checked/jsx-runtime",
}

/**
 * The module a project file's import is checked against. A project's own files see effect-ui-tsx
 * as the checker types it. A declaration file, such as a published library's, keeps the types it
 * was built with.
 */
export function checkedSpecifier(specifier: string, containingFile: string) {
  return isDeclarationFile(containingFile) ? specifier : (checked[specifier] ?? specifier)
}

// .d.ts, .d.mts and .d.cts, and the declarations of other files, such as .d.css.ts.
const isDeclarationFile = (fileName: string) => /\.d\.([cm]?ts|[^.]+\.ts)$/.test(fileName)
