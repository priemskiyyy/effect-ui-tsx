import ts from "typescript"
import { assertUnreachable } from "src/exhaustive/assertUnreachable"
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

const value: Callee = { _tag: "Value", call: "tag" }

function callee(name: ts.JsxTagNameExpression): Callee {
  if (ts.isIdentifier(name)) {
    if (name.text.includes("-")) {
      return { _tag: "Named", call: "custom", name: name.text }
    }
    // As in JSX, a name that starts in lower case is a tag, and any other names a value.
    if (/^[a-z]/.test(name.text)) {
      return { _tag: "Named", call: "el", name: name.text }
    }
    return value
  }
  if (ts.isJsxNamespacedName(name)) {
    return { _tag: "Named", call: "el", name: attributeName(name) }
  }
  if (name.kind === ts.SyntaxKind.ThisKeyword || ts.isPropertyAccessExpression(name)) {
    return value
  }
  /* c8 ignore next 2 */
  return assertUnreachable(name)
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
 * - `<Search key="s">…</Search>` as `tag(context, Search)({ ...key("s"), children: … })`
 * - `<List<string> …/>` as `tag(context, List<string>)({ … })`
 * - `<>…</>` as `fragment(context, …)`
 *
 * The call maps to the tag name, where TypeScript reports a problem with the element as a whole.
 */
export function element(translator: Translator, node: JsxNode) {
  translator.markElement()
  if (ts.isJsxFragment(node)) {
    fragment(translator, node)
    return
  }
  const { writer, source, names } = translator
  const start = node.getStart(source)
  const opening = ts.isJsxElement(node) ? node.openingElement : node
  const name = opening.tagName
  const target = callee(name)
  const content = ts.isJsxElement(node) ? node.children : undefined
  writer.span(name.getStart(source), name.end, () => {
    writer.skip(start, name.getStart(source))
    writer.write(`${names.jsx}.${target.call}(${names.context}, `)
    tag(translator, opening, target)
    let cursor = opening.attributes.pos
    for (const property of opening.attributes.properties) {
      // Whitespace and comments between attributes stay, so a @ts-expect-error there still applies.
      writer.copy(cursor, property.getStart(source))
      attribute(translator, property, target)
      writer.write(",")
      cursor = property.end
    }
    writer.skip(cursor, opening.end)
    // A component or a function view takes its children as a prop, a tag as further arguments.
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

function fragment(translator: Translator, node: ts.JsxFragment) {
  const { writer, source, names } = translator
  const start = node.getStart(source)
  const opening = node.openingFragment
  writer.span(start, opening.end, () => {
    writer.skip(start, opening.end)
    writer.write(`${names.jsx}.fragment(${names.context}`)
    children(translator, node.children, "arguments")
    writer.skip(node.closingFragment.pos, node.end)
    writer.write(")")
  })
}

// A tag of the vocabulary is written as its name in quotes, and its props follow. Any other tag is
// written as the expression it is, with its type arguments, and returns the call that takes its
// props, so a generic function view infers its type parameters from them.
function tag(
  translator: Translator,
  opening: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  target: Callee,
) {
  const { writer, source } = translator
  const name = opening.tagName
  if (target._tag === "Value") {
    writer.copy(name.getStart(source), opening.attributes.pos)
    writer.write(")({")
    return
  }
  writer.replace(name.getStart(source), name.end, JSON.stringify(target.name))
  // A tag of the vocabulary takes no type arguments.
  writer.skip(name.end, opening.attributes.pos)
  writer.write(", {")
}

/** Writes an attribute as a property: `onClick={save}` as `onClick: save`, `disabled` as `disabled: true`. */
function attribute(translator: Translator, property: ts.JsxAttributeLike, target: Callee) {
  const { writer, source } = translator
  if (ts.isJsxSpreadAttribute(property)) {
    writer.skip(property.getStart(source), property.expression.pos)
    writer.write("...")
    inside(translator, property, property.expression)
    return
  }
  if (target._tag === "Value" && attributeName(property.name) === "key") {
    key(translator, property)
    return
  }
  const name = property.name
  propertyName(translator, name)
  writer.write(": ")
  const value = property.initializer
  if (!value) {
    writer.write("true")
    return
  }
  writer.skip(name.end, value.getStart(source))
  attributeValue(translator, value)
}

// The key of a component or a function view is not one of its props: `key="a"` is written as
// `...key("a")`, which checks the key and adds nothing.
function key(translator: Translator, property: ts.JsxAttribute) {
  const { writer, source, names } = translator
  const name = property.name
  writer.replace(name.getStart(source), name.end, `...${names.jsx}.key(`)
  const value = property.initializer
  if (!value) {
    writer.write("true)")
    return
  }
  writer.skip(name.end, value.getStart(source))
  attributeValue(translator, value)
  writer.write(")")
}

function propertyName(translator: Translator, name: ts.JsxAttributeName) {
  const { writer, source } = translator
  const text = attributeName(name)
  if (isIdentifierName(text)) {
    writer.copy(name.getStart(source), name.end)
    return
  }
  // An attribute such as aria-busy or xlink:href is a quoted property name.
  writer.replace(name.getStart(source), name.end, JSON.stringify(text))
}

function attributeValue(translator: Translator, value: ts.JsxAttributeValue) {
  const { writer, source } = translator
  if (ts.isStringLiteral(value)) {
    // JSX strings take no escapes, so one with a backslash or a line break is written as JSON.
    if (/[\\\n\r]/.test(value.text)) {
      writer.replace(value.getStart(source), value.end, JSON.stringify(value.text))
      return
    }
    writer.copy(value.getStart(source), value.end)
    return
  }
  if (ts.isJsxExpression(value)) {
    if (!value.expression) {
      // `title={}`, which TypeScript itself reports.
      writer.write("undefined")
      writer.skip(value.getStart(source), value.end)
      return
    }
    inside(translator, value, value.expression)
    return
  }
  if (isJsxNode(value)) {
    element(translator, value)
    return
  }
  /* c8 ignore next 2 */
  return assertUnreachable(value)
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
  const several =
    list.filter(isMeaningful).length > 1 ||
    list.some((child) => ts.isJsxExpression(child) && !!child.dotDotDotToken)
  let written = 0
  const separate = () => {
    written++
    if (placement === "arguments") {
      translator.writer.write(", ")
      return
    }
    if (written === 1) {
      translator.writer.write(several ? " children: [" : " children: ")
      return
    }
    translator.writer.write(", ")
  }
  for (const entry of list) {
    child(translator, entry, separate)
  }
  if (placement === "prop" && several) {
    translator.writer.write("]")
  }
}

function child(translator: Translator, node: ts.JsxChild, separate: () => void) {
  const { writer, source } = translator
  if (ts.isJsxText(node)) {
    text(translator, node, separate)
    return
  }
  if (ts.isJsxExpression(node)) {
    expression(translator, node, separate)
    return
  }
  if (isJsxNode(node)) {
    writer.copy(node.pos, node.getStart(source))
    separate()
    element(translator, node)
    return
  }
  /* c8 ignore next 2 */
  return assertUnreachable(node)
}

// JSX text is written as the string it renders, in place of the text it was written as.
function text(translator: Translator, node: ts.JsxText, separate: () => void) {
  const { writer, source } = translator
  if (node.containsOnlyTriviaWhiteSpaces) {
    writer.skip(node.pos, node.end)
    return
  }
  const raw = source.text.slice(node.pos, node.end)
  const textStart = node.pos + (raw.length - raw.trimStart().length)
  const textEnd = node.pos + raw.trimEnd().length
  writer.skip(node.pos, textStart)
  separate()
  writer.replace(textStart, textEnd, JSON.stringify(jsxText(raw)))
  writer.skip(textEnd, node.end)
}

function expression(translator: Translator, node: ts.JsxExpression, separate: () => void) {
  const { writer, source, names } = translator
  const start = node.getStart(source)
  const value = node.expression
  if (!value) {
    // Only a comment: it stays, without its braces.
    writer.skip(start, start + 1)
    writer.copy(start + 1, node.end - 1)
    writer.skip(node.end - 1, node.end)
    return
  }
  separate()
  if (node.dotDotDotToken) {
    writer.write("...")
  }
  if (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) {
    // A function child receives the host: the builder, typed for the view's message.
    writer.span(start, node.end, () => {
      writer.write(`${names.jsx}.build(${names.context}, `)
      inside(translator, node, value)
      writer.write(")")
    })
    return
  }
  inside(translator, node, value)
}
