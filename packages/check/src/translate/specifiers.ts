import ts from "typescript"

// What the checker reads each of effect-ui-tsx's entry points as.
const checked: Readonly<Record<string, string>> = {
  "effect-ui-tsx": "effect-ui-tsx/checked",
  "effect-ui-tsx/jsx-runtime": "effect-ui-tsx/checked/jsx-runtime",
  "effect-ui-tsx/jsx-dev-runtime": "effect-ui-tsx/checked/jsx-runtime",
}

/** The module an import of effect-ui-tsx is checked against, or nothing for any other module. */
export const checkedSpecifier = (specifier: string): string | undefined => checked[specifier]

/**
 * A string that names a module: in an import or export, `import x = require(…)`, `import(…)`,
 * an `import("…")` type, or a `declare module` augmentation.
 */
export function isModuleSpecifier(node: ts.Node): node is ts.StringLiteral {
  // An unterminated one is a syntax error, which TypeScript reports as it was written.
  if (!ts.isStringLiteral(node) || node.isUnterminated) {
    return false
  }
  const parent = node.parent
  return (
    ((ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) &&
      parent.moduleSpecifier === node) ||
    ts.isExternalModuleReference(parent) ||
    (ts.isModuleDeclaration(parent) && parent.name === node) ||
    (ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent)) ||
    (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword)
  )
}
