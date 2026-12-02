import ts from "typescript"

/** A function a feature's view can be written as. */
export type ViewFunction = ts.ArrowFunction | ts.FunctionExpression

export const isViewFunction = (node: ts.Node | undefined): node is ViewFunction =>
  !!node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node))

/** The local names of what a file imports, by imported name, from modules that pass the test. */
function importedAs(
  source: ts.SourceFile,
  name: string,
  from: (specifier: string) => boolean,
): ReadonlySet<string> {
  const local = new Set<string>()
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      !from(statement.moduleSpecifier.text)
    ) {
      continue
    }
    const bindings = statement.importClause?.namedBindings
    if (bindings && ts.isNamedImports(bindings)) {
      for (const element of bindings.elements) {
        if ((element.propertyName ?? element.name).text === name) {
          local.add(element.name.text)
        }
      }
    }
  }
  return local
}

/** How a file refers to the feature API: the `View` type and the `component` function. */
export interface FeatureNames {
  readonly view: ReadonlySet<string>
  readonly component: ReadonlySet<string>
}

// The feature API of effect-ui-tsx, for HTML and for native views.
const isPackage = (specifier: string) =>
  specifier === "effect-ui-tsx" || specifier === "effect-ui-tsx/native"
// A feature's generated module exports its own View type.
const isPackageOrModule = (specifier: string) =>
  isPackage(specifier) || specifier === "./module" || specifier.endsWith("/module")

export function featureNames(source: ts.SourceFile): FeatureNames {
  return {
    view: importedAs(source, "View", isPackageOrModule),
    component: importedAs(source, "component", isPackage),
  }
}

/**
 * A declaration such as `const CounterView: View<typeof counterController> = (…) => …`. Its
 * annotation would fix what the view returns, so the checker writes it as `satisfies` instead.
 */
export function isAnnotatedView(
  node: ts.Node,
  names: FeatureNames,
): node is ts.VariableDeclaration & {
  type: ts.TypeReferenceNode
  initializer: ViewFunction
} {
  return (
    ts.isVariableDeclaration(node) &&
    !!node.type &&
    ts.isTypeReferenceNode(node.type) &&
    ts.isIdentifier(node.type.typeName) &&
    names.view.has(node.type.typeName.text) &&
    isViewFunction(node.initializer)
  )
}

/** The `view` of `component({ name, controller, view: (…) => … })`, written in place. */
export function isInlineView(
  node: ts.Node,
  names: FeatureNames,
): node is ts.PropertyAssignment & { initializer: ViewFunction } {
  if (
    !ts.isPropertyAssignment(node) ||
    !ts.isIdentifier(node.name) ||
    node.name.text !== "view" ||
    !isViewFunction(node.initializer)
  ) {
    return false
  }
  const call = node.parent.parent
  return (
    ts.isCallExpression(call) &&
    call.arguments[0] === node.parent &&
    ts.isIdentifier(call.expression) &&
    names.component.has(call.expression.text)
  )
}
