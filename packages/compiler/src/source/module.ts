import ts from "typescript"
import { isPascalCase } from "src/predicates/names"
import { issue, importedFunction, isCallTo, requireNode } from "src/source/syntax"

export interface Entry {
  path: string
  name: string
}

export type Wiring =
  | { _tag: "Discovered"; name: string }
  | { _tag: "Controller"; name: string; controller: Entry }
  | {
      _tag: "ControllerAndView"
      name: string
      controller: Entry
      view: Entry
    }

function importedEntry(source: ts.SourceFile, identifier: ts.Identifier): Entry {
  for (const node of source.statements.filter(ts.isImportDeclaration)) {
    const clause = node.importClause
    if (
      !clause ||
      clause.isTypeOnly ||
      !ts.isStringLiteral(node.moduleSpecifier) ||
      !node.moduleSpecifier.text.startsWith("./")
    ) {
      continue
    }
    const bindings = clause.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) {
      continue
    }
    const entry = bindings.elements.find(
      (item) => item.name.text === identifier.text && !item.isTypeOnly,
    )
    if (entry) {
      return { path: node.moduleSpecifier.text, name: (entry.propertyName ?? entry.name).text }
    }
  }
  throw issue(
    source,
    identifier.getStart(source),
    "EUI104",
    `${identifier.text} must be a named value import from this feature`,
  )
}

export function moduleDeclaration(source: ts.SourceFile): Wiring {
  const { local } = importedFunction(source, "effect-ui-tsx", "module")
  const statements = source.statements
    .filter(ts.isExpressionStatement)
    .map((node) => node.expression)
    .filter((node) => isCallTo(node, local))
  requireNode(source, statements.length === 1, "expected one module({ name }) declaration")
  const args = statements[0].arguments
  const options = args.length === 1 && args[0]
  requireNode(
    source,
    options && ts.isObjectLiteralExpression(options),
    "expected a module options object",
    statements[0],
  )
  const fields = new Map<string, ts.Expression>()
  for (const property of options.properties) {
    requireNode(
      source,
      ts.isPropertyAssignment(property) || ts.isShorthandPropertyAssignment(property),
      "use named module fields",
      property,
    )
    const key = property.name.getText(source).replace(/^(['"])(.*)\1$/, "$2")
    requireNode(
      source,
      ["name", "controller", "view"].includes(key) && !fields.has(key),
      "unknown or duplicate module field",
      property,
    )
    fields.set(key, ts.isPropertyAssignment(property) ? property.initializer : property.name)
  }
  const name = fields.get("name")
  requireNode(
    source,
    name && ts.isStringLiteral(name) && isPascalCase(name.text),
    "expected a literal PascalCase module name",
    name ?? options,
  )
  const controller = fields.get("controller")
  const view = fields.get("view")
  if (!controller) {
    requireNode(
      source,
      !view,
      "provide a controller when choosing an explicit view",
      view ?? options,
    )
    return { _tag: "Discovered", name: name.text }
  }
  requireNode(
    source,
    ts.isIdentifier(controller),
    "controller must reference an imported identifier",
    controller,
  )
  const chosen = importedEntry(source, controller)
  if (!view) {
    return { _tag: "Controller", name: name.text, controller: chosen }
  }
  requireNode(source, ts.isIdentifier(view), "view must reference an imported identifier", view)
  return {
    _tag: "ControllerAndView",
    name: name.text,
    controller: chosen,
    view: importedEntry(source, view),
  }
}
