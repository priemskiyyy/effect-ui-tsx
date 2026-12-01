import ts from "typescript"
import { isIdentifierName } from "src/predicates/identifiers"
import { jsxText } from "src/translate/text"
import type { Translator } from "src/translate/translator"

/** A JSX element, self-closing element or fragment. */
export type JsxNode = ts.JsxElement | ts.JsxSelfClosingElement | ts.JsxFragment

export const isJsxNode = (node: ts.Node): node is JsxNode =>
  ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)

// How a tag name is written as a call: a tag of the vocabulary or a custom element by its name, or
// an expression that names a component or a function view.
type Callee =
  | { readonly _tag: "Named"; readonly call: "el" | "custom"; readonly name: string }
  | { readonly _tag: "Value"; readonly call: "tag" }

function callee(name: ts.JsxTagNameExpression): Callee {
  switch (name.kind) {
    case ts.SyntaxKind.Identifier:
      if (name.text.includes("-")) {
        return { _tag: "Named", call: "custom", name: name.text }
      }
      // As in JSX, a name that starts in lower case is a tag, and any other names a value.
      return /^[a-z]/.test(name.text)
        ? { _tag: "Named", call: "el", name: name.text }
        : { _tag: "Value", call: "tag" }
    case ts.SyntaxKind.JsxNamespacedName:
      return { _tag: "Named", call: "el", name: attributeName(name) }
    case ts.SyntaxKind.ThisKeyword:
    case ts.SyntaxKind.PropertyAccessExpression:
      return { _tag: "Value", call: "tag" }
  }
}

const attributeName = (name: ts.JsxAttributeName) =>
  ts.isIdentifier(name) ? name.text : `${name.namespace.text}:${name.name.text}`

const isMeaningful = (child: ts.JsxChild) =>
  ts.isJsxText(child)
    ? !child.containsOnlyTriviaWhiteSpaces
    : !ts.isJsxExpression(child) || !!child.expression

/**
 * Writes an element as a call of the checked element functions:
 *
 * - `<button onClick={…}>Save</button>` as `el(context, "button", { onClick: … }, "Save")`
 * - `<my-element …>` as `custom(context, "my-element", { … })`
 * - `<Search key="s">…</Search>` as `tag(context, Search, { key: "s", children: … })`
 * - `<>…</>` as `fragment(context, …)`
 *
 * The call maps to the tag name, where TypeScript reports a problem with the element as a whole.
 */
export function element(translator: Translator, node: JsxNode) {
  const { writer, source, names } = translator
  translator.markElement()
  const start = node.getStart(source)
  if (ts.isJsxFragment(node)) {
    const opening = node.openingFragment
    writer.span(start, opening.end, () => {
      writer.skip(start, opening.end)
      writer.write(`${names.jsx}.fragment(${names.context}`)
      children(translator, node.children, "arguments")
      writer.skip(node.closingFragment.pos, node.end)
      writer.write(")")
    })
    return
  }
  const opening = ts.isJsxElement(node) ? node.openingElement : node
  const name = opening.tagName
  const target = callee(name)
  writer.span(name.getStart(source), name.end, () => {
    writer.skip(start, name.getStart(source))
    writer.write(`${names.jsx}.${target.call}(${names.context}, `)
    if (target._tag === "Value") {
      writer.copy(name.getStart(source), name.end)
    } else {
      writer.replace(name.getStart(source), name.end, JSON.stringify(target.name))
    }
    // Explicit type arguments, as in <List<string> …>, are left out.
    writer.skip(name.end, opening.attributes.pos)
    writer.write(", {")
    let cursor = opening.attributes.pos
    for (const property of opening.attributes.properties) {
      // Whitespace and comments between attributes stay, so a @ts-expect-error there still applies.
      writer.copy(cursor, property.getStart(source))
      attribute(translator, property)
      writer.write(",")
      cursor = property.end
    }
    writer.skip(cursor, opening.end)
    const content = ts.isJsxElement(node) ? node.children : undefined
    if (target._tag === "Value" && content) {
      children(translator, content, "prop")
    }
    writer.write("}")
    if (target._tag === "Named" && content) {
      children(translator, content, "arguments")
    }
    if (ts.isJsxElement(node)) {
      writer.skip(node.closingElement.pos, node.end)
    }
    writer.write(")")
  })
}

/** Writes an attribute as a property: `onClick={save}` as `onClick: save`, `disabled` as `disabled: true`. */
function attribute(translator: Translator, property: ts.JsxAttributeLike) {
  const { writer, source } = translator
  if (ts.isJsxSpreadAttribute(property)) {
    writer.skip(property.getStart(source), property.expression.pos)
    writer.write("...")
    inside(translator, property, property.expression)
    return
  }
  const name = property.name
  const text = attributeName(name)
  if (isIdentifierName(text)) {
    writer.copy(name.getStart(source), name.end)
  } else {
    // An attribute such as aria-busy or xlink:href is a quoted property name.
    writer.replace(name.getStart(source), name.end, JSON.stringify(text))
  }
  writer.write(": ")
  const value = property.initializer
  if (!value) {
    writer.write("true")
    return
  }
  writer.skip(name.end, value.getStart(source))
  if (ts.isStringLiteral(value)) {
    // JSX strings take no escapes, so one with a backslash or a line break is written as JSON.
    if (/[\\\n\r]/.test(value.text)) {
      writer.replace(value.getStart(source), value.end, JSON.stringify(value.text))
    } else {
      writer.copy(value.getStart(source), value.end)
    }
  } else if (ts.isJsxExpression(value)) {
    if (value.expression) {
      inside(translator, value, value.expression)
    } else {
      writer.write("undefined")
      writer.skip(value.getStart(source), value.end)
    }
  } else {
    element(translator, value)
  }
}

// Writes the expression inside braces, `{…}`, without the braces themselves.
function inside(
  translator: Translator,
  braces: ts.JsxExpression | ts.JsxSpreadAttribute,
  expression: ts.Expression,
) {
  const { writer, source } = translator
  writer.skip(braces.getStart(source), expression.pos)
  translator.emit(expression)
  writer.copy(expression.end, braces.end - 1)
  writer.skip(braces.end - 1, braces.end)
}

/**
 * Writes an element's children, as further arguments of its call, or as the `children` prop of a
 * component or function view: one child as itself, several as a list. A comment between children
 * is kept, so a `{/* @ts-expect-error *\/}` before a child still applies to it.
 */
function children(
  translator: Translator,
  list: ts.NodeArray<ts.JsxChild>,
  placement: "arguments" | "prop",
) {
  const { writer, source, names } = translator
  const count = list.filter(isMeaningful).length
  const several =
    count > 1 || list.some((child) => ts.isJsxExpression(child) && !!child.dotDotDotToken)
  let written = 0
  const separate = () => {
    if (placement === "arguments") {
      writer.write(", ")
    } else if (written === 0) {
      writer.write(several ? " children: [" : " children: ")
    } else {
      writer.write(", ")
    }
    written++
  }
  for (const child of list) {
    switch (child.kind) {
      case ts.SyntaxKind.JsxText: {
        if (child.containsOnlyTriviaWhiteSpaces) {
          writer.skip(child.pos, child.end)
          break
        }
        const raw = source.text.slice(child.pos, child.end)
        const textStart = child.pos + (raw.length - raw.trimStart().length)
        const textEnd = child.pos + raw.trimEnd().length
        writer.skip(child.pos, textStart)
        separate()
        writer.replace(textStart, textEnd, JSON.stringify(jsxText(raw)))
        writer.skip(textEnd, child.end)
        break
      }
      case ts.SyntaxKind.JsxExpression: {
        const expression = child.expression
        const start = child.getStart(source)
        if (!expression) {
          // Only a comment: it stays, without its braces.
          writer.skip(start, start + 1)
          writer.copy(start + 1, child.end - 1)
          writer.skip(child.end - 1, child.end)
          break
        }
        separate()
        if (child.dotDotDotToken) {
          writer.write("...")
        }
        if (ts.isArrowFunction(expression) || ts.isFunctionExpression(expression)) {
          // A function child receives the host: the builder, typed for the view's message.
          writer.span(start, child.end, () => {
            writer.write(`${names.jsx}.build(${names.context}, `)
            inside(translator, child, expression)
            writer.write(")")
          })
        } else {
          inside(translator, child, expression)
        }
        break
      }
      case ts.SyntaxKind.JsxElement:
      case ts.SyntaxKind.JsxSelfClosingElement:
      case ts.SyntaxKind.JsxFragment:
        writer.copy(child.pos, child.getStart(source))
        separate()
        element(translator, child)
        break
    }
  }
  if (placement === "prop" && several) {
    writer.write("]")
  }
}
