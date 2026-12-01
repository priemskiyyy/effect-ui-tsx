import ts from "typescript"
import { element, isJsxNode } from "src/translate/elements"
import type { Names } from "src/translate/names"
import {
  featureNames,
  isAnnotatedView,
  isInlineView,
  type FeatureNames,
  type ViewFunction,
} from "src/translate/views"
import type { Writer } from "src/translate/writer"

/**
 * Walks a source file and writes it out with every JSX element translated. Code without JSX is
 * copied as it is. A feature's view gains a context parameter, which the elements inside it are
 * checked against. Elements anywhere else are checked against the file's loose context.
 */
export class Translator {
  readonly features: FeatureNames
  private views = 0
  private elements = 0
  private loose = false

  constructor(
    readonly source: ts.SourceFile,
    readonly writer: Writer,
    readonly names: Names,
  ) {
    this.features = featureNames(source)
  }

  /** Whether the file has any JSX, and so any translation. */
  get translated() {
    return this.elements > 0
  }

  /** Records an element, and whether it is written outside a feature's view. */
  markElement() {
    this.elements++
    if (this.views === 0) {
      this.loose = true
    }
  }

  /** Writes the source text of a node, from its full start to its end. */
  emit(node: ts.Node) {
    if (isJsxNode(node)) {
      this.writer.copy(node.pos, node.getStart(this.source))
      element(this, node)
    } else if (isAnnotatedView(node, this.features)) {
      this.annotatedView(node)
    } else if (isInlineView(node, this.features)) {
      this.between(node, node.pos, node.initializer.pos)
      this.view(node.initializer)
    } else {
      this.between(node, node.pos, node.end)
    }
  }

  // Copies the text of a node from `start` to `end`, writing each child in it through `emit`.
  private between(node: ts.Node, start: number, end: number) {
    let cursor = start
    ts.forEachChild(node, (child) => {
      if (child.pos >= start && child.end <= end) {
        this.writer.copy(cursor, child.pos)
        this.emit(child)
        cursor = child.end
      }
    })
    this.writer.copy(cursor, end)
  }

  // `const V: View<C> = (…) => …` becomes `const V = view<View<C>>()((…, context) => …)`: the
  // annotation stays on its line and types the view, which keeps its own return type.
  private annotatedView(
    node: ts.VariableDeclaration & { type: ts.TypeReferenceNode; initializer: ViewFunction },
  ) {
    const { writer, source, names } = this
    this.between(node, node.pos, node.name.end)
    writer.skip(node.name.end, node.type.getStart(source))
    writer.write(` = ${names.jsx}.view<`)
    writer.copy(node.type.getStart(source), node.type.end)
    writer.write(">()(")
    writer.skip(node.type.end, node.initializer.pos)
    this.view(node.initializer)
    writer.write(")")
    writer.copy(node.initializer.end, node.end)
  }

  // Writes a feature's view with the context parameter added after its props. A view that already
  // takes more than its props is written as it is.
  private view(node: ViewFunction) {
    const { writer, source, names } = this
    const [props, ...others] = node.parameters
    if (others.length > 0 || props?.dotDotDotToken) {
      this.between(node, node.pos, node.end)
      return
    }
    this.views++
    const close = node
      .getChildren(source)
      .find((child) => child.kind === ts.SyntaxKind.CloseParenToken)
    if (close) {
      this.between(node, node.pos, close.getStart(source))
      writer.write(props ? `, ${names.context}` : `${names.props}, ${names.context}`)
      this.between(node, close.getStart(source), node.end)
    } else {
      // An arrow without parentheses, which always has its one parameter: `props => …`.
      const [parameter] = node.parameters
      writer.copy(node.pos, parameter.getStart(source))
      writer.write("(")
      this.between(node, parameter.getStart(source), parameter.end)
      writer.write(`, ${names.context})`)
      this.between(node, parameter.end, node.end)
    }
    this.views--
  }

  /** Adds what the translated elements refer to: the element functions, and the loose context. */
  finish() {
    const { names } = this
    this.writer.write(`\nimport * as ${names.jsx} from "effect-ui-tsx/checked/jsx-runtime"\n`)
    if (this.loose) {
      this.writer.write(`declare const ${names.context}: ${names.jsx}.Loose\n`)
    }
  }
}
