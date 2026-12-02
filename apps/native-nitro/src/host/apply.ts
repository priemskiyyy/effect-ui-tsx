import { borderPieces, type BorderPiece } from "./borders.ts"
import { optionOf } from "./gestures.ts"
import { applyLayout, layoutOf, type Layout } from "./layout.ts"
import { lookOf, typographyOf, type Look, type Typography } from "./look.ts"
import type { NitroNode } from "./node.ts"
import {
  Application,
  layoutApi,
  layoutNode,
  type ContainerView,
  type Label,
  type TextInput,
  type View,
} from "./nitro.ts"

// What a node's props ask of its views. Effect UI's native builders put style keys straight into
// an element's props, as React Native's Fabric takes them, so a node's props are its style too.

type Style = Readonly<Record<string, unknown>>

export interface Insets {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
}

// A style list, as `pressedStyle` may be, flattened with later entries winning.
export function flatten(style: unknown): Style {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flatten))
  }
  return typeof style === "object" && style !== null ? (style as Style) : {}
}

/** The style a node shows now: its props, its press style while held, then its animated values. */
export function styleOf(node: NitroNode, animated: Style = {}): Style {
  const pressed = node.pressed ? flatten(optionOf(node, "pressIn", "pressedStyle")) : {}
  return { ...node.props, ...pressed, ...animated }
}

// A scroll grows and shrinks to fill its parent, as React Native's ScrollView does.
const scrollDefaults: Style = { flexGrow: 1, flexShrink: 1 }

function layoutFor(node: NitroNode, style: Style, insets: Insets): Layout {
  if (node.tag === "scroll") {
    const flexed = "flex" in style || "flexGrow" in style || "flexShrink" in style
    const layout = layoutOf(flexed ? style : { ...scrollDefaults, ...style }, true)
    return style["horizontal"] === true ? { ...layout, flexDirection: "row" } : layout
  }
  const layout = layoutOf(style)
  if (node.tag !== "safeArea") {
    return layout
  }
  // A safe area keeps its content clear of the notch and the home indicator.
  const [left, right, top, bottom] = layout.padding
  const pad = (length: typeof left, inset: number) => ({ ...length, value: length.value + inset })
  return {
    ...layout,
    padding: [
      pad(left, insets.left),
      pad(right, insets.right),
      pad(top, insets.top),
      pad(bottom, insets.bottom),
    ],
  }
}

const isContainer = (view: View): view is ContainerView =>
  typeof (view as Partial<ContainerView>).setBoxShadows === "function"

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// A gradient as NitroUI takes it. Two clear colors take the last gradient away.
function gradientFor(
  gradient: Look["gradient"],
): Parameters<ContainerView["setBackgroundGradient"]>[0] {
  if (gradient === undefined) {
    return { colors: [0, 0] }
  }
  const { colors, locations, start, end } = gradient
  return locations === undefined
    ? { colors: [...colors], start, end }
    : { colors: [...colors], locations: [...locations], start, end }
}

/** Sets on `view` what differs between `next` and `previous`, or all of `next` without one. */
export function applyLook(view: View, next: Look, previous: Look | undefined): void {
  if (previous?.background !== next.background) {
    view.setBackgroundColor(next.background)
  }
  if (isContainer(view) && !same(previous?.gradient, next.gradient)) {
    view.setBackgroundGradient(gradientFor(next.gradient))
  }
  if (previous?.borderColor !== next.borderColor) {
    view.setBorderColor(next.borderColor)
  }
  if (previous?.borderWidth !== next.borderWidth) {
    view.borderWidth = next.borderWidth ?? 0
  }
  if (previous?.cornerRadius !== next.cornerRadius) {
    view.cornerRadius = next.cornerRadius
  }
  if (previous?.cornerCurve !== next.cornerCurve) {
    view.cornerCurve = next.cornerCurve
  }
  if (previous?.opacity !== next.opacity) {
    view.opacity = next.opacity
  }
  if (!same(previous?.translate, next.translate)) {
    view.setTranslation(next.translate[0], next.translate[1], 0)
  }
  if (!same(previous?.scale, next.scale)) {
    view.setScale(next.scale[0], next.scale[1], 1)
  }
  if (previous?.rotation !== next.rotation) {
    view.setRotation(next.rotation)
  }
  if (previous?.clips !== next.clips) {
    view.clipsToBounds = next.clips
  }
  if (isContainer(view) && !same(previous?.shadows, next.shadows)) {
    view.setBoxShadows(next.shadows.map((shadow) => ({ ...shadow })))
  }
}

function applyTypography(label: Label, next: Typography, previous: Typography | undefined) {
  if (previous?.color !== next.color) {
    label.color = next.color
  }
  if (previous?.fontSize !== next.fontSize) {
    label.fontSize = next.fontSize
  }
  if (previous?.fontWeight !== next.fontWeight) {
    label.fontWeight = next.fontWeight
  }
  if (previous?.lineHeight !== next.lineHeight) {
    label.lineHeight = next.lineHeight
  }
  if (previous?.textAlign !== next.textAlign) {
    label.textAlign = next.textAlign
  }
  if (previous?.numberOfLines !== next.numberOfLines) {
    label.numberOfLines = next.numberOfLines
  }
}

/** Sets on `node`'s views what its style asks for now. Layout is solved after, for the tree. */
export function applyNode(node: NitroNode, insets: Insets, animated?: Style): void {
  const view = node.view
  if (view === undefined) {
    return
  }
  const style = styleOf(node, animated)
  const applied = node.applied
  // A container draws its border with views of its own, beneath its children.
  const drawsBorders = node.tag === "view" || node.tag === "safeArea"
  const full = lookOf(style, node.tag === "scroll")
  const look = drawsBorders ? { ...full, borderColor: undefined, borderWidth: undefined } : full
  applyLook(view, look, applied.look)
  applied.look = look
  if (drawsBorders) {
    applyBorders(node, view, borderPieces(style), full)
  }
  const layout = layoutFor(node, style, insets)
  applyLayout(layoutApi(), layoutNode(view), layout, applied.layout)
  applied.layout = layout
  if (node.tag === "text") {
    const label = view as Label
    const typography = typographyOf(style, node.props["numberOfLines"])
    applyTypography(label, typography, applied.typography)
    applied.typography = typography
    const text = node.joinedText
    if (applied.text !== text) {
      label.text = text
      applied.text = text
    }
  }
  if (node.tag === "input") {
    applyInput(node, view as TextInput)
  }
  if (node.content !== undefined) {
    applyContent(node, node.content)
  }
  view.afterUpdate()
}

// The first of a node's children that has a view, which border views go in front of.
function firstChildView(node: NitroNode): View | undefined {
  for (let child = node.first; child !== undefined; child = child.next) {
    if (child.view !== undefined) {
      return child.view
    }
  }
  return undefined
}

function applyBorders(
  node: NitroNode,
  view: View,
  pieces: ReadonlyArray<BorderPiece>,
  look: Look,
): void {
  const api = layoutApi()
  const wanted = new Set(pieces.map((piece) => piece.name))
  for (const [name, drawn] of node.borders) {
    if (!wanted.has(name as BorderPiece["name"])) {
      view.removeChild(drawn.view)
      api.NLRemoveChild(layoutNode(view), layoutNode(drawn.view))
      node.borders.delete(name)
    }
  }
  for (const piece of pieces) {
    let drawn = node.borders.get(piece.name)
    if (drawn === undefined) {
      const created = Application.createView()
      created.isUserInteractionEnabled = false
      const before = firstChildView(node)
      if (before === undefined) {
        view.appendChild(created)
        api.NLAppendChild(layoutNode(view), layoutNode(created))
      }
      if (before !== undefined) {
        view.insertBefore(created, before)
        api.NLInsertBefore(layoutNode(view), layoutNode(created), layoutNode(before))
      }
      drawn = { view: created, layout: undefined }
      node.borders.set(piece.name, drawn)
    }
    const layout = layoutOf(piece.layout)
    applyLayout(api, layoutNode(drawn.view), layout, drawn.layout)
    drawn.layout = layout
    if (piece.name === "frame") {
      drawn.view.borderWidth = piece.width
      drawn.view.setBorderColor(piece.color)
      drawn.view.cornerRadius = look.cornerRadius
      drawn.view.cornerCurve = look.cornerCurve
    }
    if (piece.name !== "frame") {
      drawn.view.setBackgroundColor(piece.color)
    }
    drawn.view.afterUpdate()
  }
}

// A scroll's content: laid out by `contentContainerStyle`, never shrunk to the scroll's size.
function applyContent(node: NitroNode, content: View): void {
  const style = { flexShrink: 0, ...flatten(node.props["contentContainerStyle"]) }
  const applied = node.applied
  const look = lookOf(style)
  applyLook(content, look, applied.contentLook)
  applied.contentLook = look
  const base = layoutOf(style)
  const layout =
    node.props["horizontal"] === true ? { ...base, flexDirection: "row" as const } : base
  applyLayout(layoutApi(), layoutNode(content), layout, applied.contentLayout)
  applied.contentLayout = layout
  content.afterUpdate()
}

function applyInput(node: NitroNode, input: TextInput): void {
  const placeholder = node.props["placeholder"]
  const text = typeof placeholder === "string" ? placeholder : undefined
  if (node.applied.placeholder !== text) {
    input.placeholder = text
    node.applied.placeholder = text
  }
  // A controlled input shows its Model's value; setting the same text would move the caret.
  if (node.value !== undefined && input.text !== node.value) {
    input.setText(node.value)
  }
}
