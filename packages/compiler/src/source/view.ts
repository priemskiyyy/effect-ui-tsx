import ts from "typescript"
import { issue } from "src/source/syntax"

/** Fails unless the view file has a named value export of the given name. */
export function requireViewExport(source: ts.SourceFile, name: string) {
  const exists = source.statements.some((node) => {
    if (ts.isExportDeclaration(node)) {
      const exports = node.exportClause
      return (
        exports &&
        ts.isNamedExports(exports) &&
        exports.elements.some((entry) => !entry.isTypeOnly && entry.name.text === name) &&
        !node.isTypeOnly
      )
    }
    if (
      !ts.canHaveModifiers(node) ||
      !ts.getModifiers(node)?.some((item) => item.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      return false
    }
    if (ts.isFunctionDeclaration(node)) {
      return (
        node.name?.text === name &&
        !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
      )
    }
    return (
      ts.isVariableStatement(node) &&
      node.declarationList.declarations.some(
        (item) => ts.isIdentifier(item.name) && item.name.text === name,
      )
    )
  })
  if (!exists) {
    const candidate = source.statements.find(
      (node) => ts.isFunctionDeclaration(node) && node.name?.text === name,
    )
    throw issue(
      source,
      candidate?.getStart(source) ?? 0,
      "EUI103",
      `expected a named view export "${name}"`,
    )
  }
}
