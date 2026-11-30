import type { TSESTree } from "@typescript-eslint/types"
const codePath = /(?:^|\/)[^/]*\.effect-ui(?:\.[cm]?[jt]sx?)?$/

// The scope, AST and reporting operations used by both lint engines.
interface RuleContext {
  filename: string
  sourceCode: {
    ast: TSESTree.Program
    getDeclaredVariables(node: TSESTree.ImportDeclaration): ReadonlyArray<{
      defs: ReadonlyArray<{ node: TSESTree.Node }>
      references: ReadonlyArray<{ identifier: TSESTree.Identifier | TSESTree.JSXIdentifier }>
    }>
  }
  report(issue: { node: TSESTree.Node; messageId: "invalid" }): unknown
}
type VisitedNode =
  | TSESTree.ImportDeclaration
  | TSESTree.ExportNamedDeclaration
  | TSESTree.ExportAllDeclaration
  | TSESTree.ImportExpression
type Listeners = { [Node in VisitedNode as Node["type"]]?: (node: Node) => unknown }
type Create = (context: RuleContext) => Listeners
function rule(description: string, listeners: Create) {
  return {
    meta: {
      type: "problem" as const,
      docs: { description },
      schema: [],
      messages: { invalid: description },
    },
    create: listeners,
  }
}

const publicImports = rule(
  "Import the feature's public module instead of a generated implementation.",
  (context) => {
    function inspect(
      node:
        | TSESTree.ImportDeclaration
        | TSESTree.ExportNamedDeclaration
        | TSESTree.ExportAllDeclaration
        | TSESTree.ImportExpression,
    ) {
      if (
        node.source?.type === "Literal" &&
        typeof node.source.value === "string" &&
        codePath.test(node.source.value)
      ) {
        context.report({ node: node.source, messageId: "invalid" })
      }
    }
    return {
      ImportDeclaration: inspect,
      ExportNamedDeclaration: inspect,
      ExportAllDeclaration: inspect,
      ImportExpression: inspect,
    }
  },
)

const viewType = rule("Import View as a type from the feature module.", (context) => ({
  ImportDeclaration(node) {
    if (
      node.importKind === "type" ||
      !/^\.\.?\/(?:.*\/)?module(?:\.ts)?$/.test(node.source.value)
    ) {
      return
    }
    for (const item of node.specifiers) {
      if (item.type !== "ImportSpecifier" || item.importKind === "type") {
        continue
      }
      if (item.imported.type === "Identifier" && item.imported.name === "View") {
        context.report({ node: item, messageId: "invalid" })
      }
    }
  },
}))

function validOptions(call: TSESTree.CallExpression, localImports: Set<string> | undefined) {
  const [options] = call.arguments
  if (call.arguments.length !== 1 || options.type !== "ObjectExpression") {
    return false
  }
  const keys = new Set()
  for (const property of options.properties) {
    if (property.type !== "Property" || property.computed) {
      return false
    }
    const key = property.key.type === "Identifier" ? property.key.name : property.key.value
    if (keys.has(key)) {
      return false
    }
    keys.add(key)
    if (key === "name") {
      if (
        property.value.type !== "Literal" ||
        typeof property.value.value !== "string" ||
        !/^[A-Z][A-Za-z0-9]*$/.test(property.value.value)
      ) {
        return false
      }
      continue
    }
    if (key !== "controller" && key !== "view") {
      return false
    }
    if (property.value.type !== "Identifier") {
      return false
    }
    if (localImports && !localImports.has(property.value.name)) {
      return false
    }
  }
  if (keys.has("view") && !keys.has("controller")) {
    return false
  }
  return keys.has("name")
}

const literalName = rule(
  "Use a literal PascalCase name and choose discovery, a controller, or a controller and view.",
  (context) => {
    const descriptor = /(?:^|[\\/])module\.ts$/.test(context.filename)
    function imports() {
      const names = new Set<string>()
      for (const node of context.sourceCode.ast.body) {
        if (
          node.type !== "ImportDeclaration" ||
          node.importKind === "type" ||
          !node.source.value.startsWith("./")
        ) {
          continue
        }
        for (const spec of node.specifiers) {
          if (spec.type === "ImportSpecifier" && spec.importKind !== "type") {
            names.add(spec.local.name)
          }
        }
      }
      return names
    }
    return {
      ImportDeclaration(node) {
        if (node.source.value !== "effect-ui-tsx" || node.importKind === "type") {
          return
        }
        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          const specifier = variable.defs[0].node
          if (
            specifier.type !== "ImportSpecifier" ||
            specifier.importKind === "type" ||
            specifier.imported.type !== "Identifier" ||
            specifier.imported.name !== "module"
          ) {
            continue
          }
          const localImports = descriptor ? imports() : undefined
          let count = 0
          for (const reference of variable.references) {
            const call = reference.identifier.parent
            if (call.type !== "CallExpression" || call.callee !== reference.identifier) {
              continue
            }
            if (
              call.parent.type === "ExpressionStatement" &&
              call.parent.parent.type === "Program"
            ) {
              count++
            }
            if (!validOptions(call, localImports)) {
              context.report({ node: call, messageId: "invalid" })
            }
          }
          if (descriptor && count !== 1) {
            context.report({ node: specifier, messageId: "invalid" })
          }
        }
      },
    }
  },
)

// ponytail: View and ViewProps are matched by name. Follow import aliases if a project renames them.
const viewTypes = new Set(["View", "ViewProps"])

// Whether an identifier is the x of View<typeof x> or ViewProps<typeof x>.
function namesViewController(identifier: TSESTree.Node) {
  const query = identifier.parent
  if (query?.type !== "TSTypeQuery") {
    return false
  }
  const reference = query.parent.parent
  return (
    reference?.type === "TSTypeReference" &&
    reference.typeName.type === "Identifier" &&
    viewTypes.has(reference.typeName.name)
  )
}

const controllerType = rule(
  "Import a controller as a type when the file uses it only to type a view.",
  (context) => ({
    ImportDeclaration(node) {
      if (node.importKind === "type") {
        return
      }
      for (const variable of context.sourceCode.getDeclaredVariables(node)) {
        const specifier = variable.defs[0]!.node
        if (specifier.type === "ImportSpecifier" && specifier.importKind === "type") {
          continue
        }
        const uses = variable.references.map((reference) => reference.identifier)
        if (
          uses.some(namesViewController) &&
          uses.every((use) => use.parent.type === "TSTypeQuery")
        ) {
          context.report({ node: specifier, messageId: "invalid" })
        }
      }
    },
  }),
)

function hasLiteralName(call: TSESTree.CallExpression) {
  const [options] = call.arguments
  if (options?.type !== "ObjectExpression") {
    return false
  }
  return options.properties.some((property) => {
    if (property.type !== "Property" || property.computed) {
      return false
    }
    const key = property.key.type === "Identifier" ? property.key.name : property.key.value
    return (
      key === "name" &&
      property.value.type === "Literal" &&
      typeof property.value.value === "string" &&
      /^[A-Z][A-Za-z0-9]*$/.test(property.value.value)
    )
  })
}

const componentDeclaration = rule(
  "Pass component() an object literal with a literal PascalCase name.",
  (context) => ({
    ImportDeclaration(node) {
      if (node.source.value !== "effect-ui-tsx" || node.importKind === "type") {
        return
      }
      for (const variable of context.sourceCode.getDeclaredVariables(node)) {
        const specifier = variable.defs[0]!.node
        if (
          specifier.type !== "ImportSpecifier" ||
          specifier.imported.type !== "Identifier" ||
          specifier.imported.name !== "component"
        ) {
          continue
        }
        for (const reference of variable.references) {
          const call = reference.identifier.parent
          if (
            call.type === "CallExpression" &&
            call.callee === reference.identifier &&
            !hasLiteralName(call)
          ) {
            context.report({ node: call, messageId: "invalid" })
          }
        }
      }
    },
  }),
)

export const rules = {
  "no-generated-imports": publicImports,
  "type-only-view-import": viewType,
  "valid-module-declaration": literalName,
  "type-only-controller-import": controllerType,
  "valid-component-declaration": componentDeclaration,
}

export interface LintPlugin {
  meta: { name: string; version: string }
  rules: typeof rules
}
