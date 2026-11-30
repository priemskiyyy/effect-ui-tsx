import ts from "typescript"
import type { DiagnosticCode } from "src/source/diagnostics"
import { SourceSyntaxException } from "src/exceptions/SourceSyntaxException"

export function issue(
  source: ts.SourceFile,
  position: number,
  code: DiagnosticCode,
  detail: string,
) {
  const { line, character } = source.getLineAndCharacterOfPosition(position)
  return new SourceSyntaxException(
    code,
    {
      file: source.fileName,
      line: line + 1,
      column: character,
      lineText: source.text.split(/\r?\n/)[line],
    },
    detail,
  )
}

export function parseFile(path: string, text: string) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
  // TypeScript records parser diagnostics on SourceFile but omits them from its public declaration.
  const diagnostic = (source as ts.SourceFile & { parseDiagnostics: ts.DiagnosticWithLocation[] })
    .parseDiagnostics[0]
  if (diagnostic) {
    throw issue(
      source,
      diagnostic.start,
      `TS${diagnostic.code}`,
      ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    )
  }
  return source
}

export function requireNode(
  source: ts.SourceFile,
  condition: unknown,
  explanation: string,
  node: ts.Node = source,
  code: DiagnosticCode = "EUI100",
): asserts condition {
  if (!condition) {
    throw issue(source, node.getStart(source), code, explanation)
  }
}

export function importedFunction(source: ts.SourceFile, specifier: string, name: string) {
  for (const node of source.statements.filter(ts.isImportDeclaration)) {
    if (!ts.isStringLiteral(node.moduleSpecifier) || node.moduleSpecifier.text !== specifier) {
      continue
    }
    if (node.importClause?.isTypeOnly) {
      continue
    }
    const bindings = node.importClause?.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) {
      continue
    }
    const item = bindings.elements.find(
      (entry) => !entry.isTypeOnly && (entry.propertyName ?? entry.name).text === name,
    )
    if (item) {
      return { local: item.name.text, node, bindings }
    }
  }
  throw issue(source, 0, "EUI101", `expected a named import of ${name} from "${specifier}"`)
}

export function isCallTo(node: ts.Expression | undefined, name: string): node is ts.CallExpression {
  return (
    !!node &&
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === name
  )
}

// Whether an expression is name(…) followed by any chain of method calls, such as
// controller().props(…).actions(…).
function startsWithCallTo(
  node: ts.Expression | undefined,
  name: string,
): node is ts.CallExpression {
  let call = node
  while (call && ts.isCallExpression(call) && ts.isPropertyAccessExpression(call.expression)) {
    call = call.expression.expression
  }
  return isCallTo(call, name)
}

/** The one exported `const x = name(…)` of a file, where the call may continue as a chain. */
export function exportedCall(source: ts.SourceFile, name: string) {
  const entries = source.statements
    .filter(ts.isVariableStatement)
    .filter((node) =>
      node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword),
    )
    .flatMap((node) => [...node.declarationList.declarations])
    .flatMap((node) =>
      ts.isIdentifier(node.name) && startsWithCallTo(node.initializer, name)
        ? [{ name: node.name.text, call: node.initializer }]
        : [],
    )
  requireNode(source, entries.length === 1, `expected one exported declaration using ${name}()`)
  return entries[0]
}
