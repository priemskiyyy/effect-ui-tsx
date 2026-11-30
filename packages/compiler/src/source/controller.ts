import ts from "typescript"
import { isReservedAction } from "src/predicates/names"
import { exportedCall, importedFunction, requireNode } from "src/source/syntax"

/**
 * Reads a controller file: the name it exports, its action names, and the same source with its
 * `controller` import pointed at the generated bindings, which breaks the import cycle.
 */
export function controllerInfo(
  source: ts.SourceFile,
  publicPath = "../module",
  bindingPath = "../bindings.effect-ui",
) {
  const { local, node, bindings } = importedFunction(source, publicPath, "controller")
  const entry = exportedCall(source, local)
  // The chain names its actions in .actions(…), and may continue with .subscriptions(…).
  let step: ts.Expression = entry.call
  let named: ts.CallExpression | undefined
  while (ts.isCallExpression(step) && ts.isPropertyAccessExpression(step.expression)) {
    if (step.expression.name.text === "actions") {
      named = step
    }
    step = step.expression.expression
  }
  requireNode(source, named, "name the controller's actions with .actions(…)", entry.call)
  const callback = named.arguments[0]
  let body = callback && ts.isArrowFunction(callback) ? callback.body : undefined
  while (body && ts.isParenthesizedExpression(body)) {
    body = body.expression
  }
  requireNode(
    source,
    body && ts.isObjectLiteralExpression(body),
    "return an object literal of named actions",
  )
  const actions = body.properties.map((prop) => {
    requireNode(
      source,
      ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name),
      "expected an explicit identifier for each action",
      prop,
    )
    requireNode(
      source,
      !isReservedAction(prop.name.text),
      `Action "${prop.name.text}" is reserved by Effect UI`,
      prop.name,
      "EUI102",
    )
    return prop.name.text
  })
  requireNode(
    source,
    actions.length && new Set(actions).size === actions.length,
    "expected nonempty, unique action names",
  )
  const remaining = bindings.elements.filter((item) => item.name.text !== local)
  const controllerImport = local === "controller" ? "controller" : "controller as " + local
  const oldImport = remaining.length
    ? `import { ${remaining.map((item) => item.getText(source)).join(", ")} } from ${JSON.stringify(publicPath)}\n`
    : ""
  const replacement =
    oldImport + `import { ${controllerImport} } from ${JSON.stringify(bindingPath)}`
  return {
    name: entry.name,
    actions,
    implementation:
      source.text.slice(0, node.getStart()) +
      replacement +
      source.text.slice(node.moduleSpecifier.end),
  }
}
