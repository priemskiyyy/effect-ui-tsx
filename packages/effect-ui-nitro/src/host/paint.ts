import {
  Application,
  layoutNode,
  nitro,
  type ContainerView,
  type ImageView,
  type RichText,
  type ScrollView,
  type TextInput,
  type View,
} from "../nitro.ts"
import { borderPieces, type BorderPiece } from "../style/borders.ts"
import { nativeColor } from "../style/color.ts"
import {
  indicatorLookOf,
  refreshLookOf,
  resizeModeOf,
  scrollEvents,
  scrollPhasesOf,
  switchLookOf,
  switchStyleOf,
} from "../style/controls.ts"
import { inRow, layoutOf, padded, type Layout } from "../style/layout.ts"
import { lookOf, type Look } from "../style/look.ts"
import { textContentOf } from "../style/text.ts"
import { accessibilityOf, inputLookOf, keyboardTapsOf } from "../style/traits.ts"
import { equal, flatten, type Style } from "../style/values.ts"
import { fire, isPressable, optionOf } from "./events.ts"
import { imageSourceOf, showImage } from "./image.ts"
import { applyLayout } from "./layout.ts"
import { isElement, NitroNode, type Element } from "./node.ts"
import { insertView, removeView } from "./views.ts"

// Sets a node's views from its style: how it looks, its border, its layout, what only its element
// has, such as a text's runs or an input's keyboard, and what it is to VoiceOver and UI tests.
// Effect UI's native builders put style keys straight into an element's props, as Fabric takes
// them, so a node's props are its style. Layout is set here and solved after, once for the whole
// tree (see commit.ts). Each part reaches the views only when it changed (see painted.ts).

/** The style a node shows now: its props, its press style while held, then its animated values. */
export function styleOf(node: NitroNode): Style {
  const pressed = node.pressed ? flatten(optionOf(node, "pressIn", "pressedStyle")) : {}
  return { ...node.props, ...pressed, ...node.motion?.shown }
}

/** Sets `node`'s views from its style. */
export function paint(node: NitroNode): void {
  const view = node.view
  if (view !== undefined && isElement(node.tag)) {
    paintElement(node.tag, node, view)
  }
}

/** The view each element is drawn with (see host.ts). */
interface Views {
  readonly view: ContainerView
  readonly safeArea: ContainerView
  readonly scroll: ScrollView
  readonly text: RichText
  readonly input: TextInput
  readonly image: ImageView
  readonly switch: ContainerView
  readonly activityIndicator: ContainerView
  readonly modal: ContainerView
}

/** How an element is drawn, past what every element has. */
interface Kind<V extends View> {
  /** Its style with what the element itself adds, such as a switch's own size. */
  readonly style?: (style: Style, node: NitroNode) => Style
  /** The layout its style asks for. */
  readonly layout: (style: Style, node: NitroNode) => Layout
  /** Whether it clips its content, as a scroll view does. */
  readonly clips: boolean
  /**
   * Its view as a container view, when it is one: such a view draws a gradient and shadows, and
   * its border beneath its children, as React Native does (see style/borders.ts).
   */
  readonly container?: (view: V) => ContainerView
  /** Sets what only this element has. */
  readonly paint?: (node: NitroNode, view: V, style: Style) => void
}

const kinds: { readonly [E in Element]: Kind<Views[E]> } = {
  view: { layout: (style) => layoutOf(style), clips: false, container: (view) => view },
  // A safe area keeps its content clear of the notch and the home indicator.
  safeArea: {
    layout: (style, node) => padded(layoutOf(style), node.safeArea),
    clips: false,
    container: (view) => view,
  },
  scroll: { layout: scrollLayout, clips: true, paint: paintScroll },
  text: { layout: (style) => layoutOf(style), clips: false, paint: paintText },
  input: { layout: (style) => layoutOf(style), clips: false, paint: paintInput },
  // As React Native's, an image clips what it draws to its bounds.
  image: { layout: (style) => layoutOf(style), clips: true, paint: paintImage },
  switch: {
    style: (style, node) => switchStyleOf(style, node.control),
    layout: (style) => layoutOf(style),
    clips: false,
    container: (view) => view,
    paint: paintSwitch,
  },
  // A modal fills its view controller's view, which its content lays out in.
  modal: {
    layout: (style) =>
      layoutOf({ ...style, position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }),
    clips: false,
    container: (view) => view,
  },
  activityIndicator: {
    layout: (style) => layoutOf(style),
    clips: false,
    container: (view) => view,
    paint: (node, view) =>
      node.painted.indicator.set(indicatorLookOf(node.props), (look) =>
        nitro().kit.setActivityIndicator(view, look),
      ),
  },
}

function paintElement<E extends Element>(
  tag: E,
  node: NitroNode,
  // The view host.ts made for this element.
  view: View,
): void {
  const kind = kinds[tag]
  const drawn = view as Views[E]
  const shown = styleOf(node)
  const style = kind.style === undefined ? shown : kind.style(shown, node)
  const container = kind.container?.(drawn)
  const look = lookOf(style, kind.clips)
  // A container draws its border with views of its own, beneath its children.
  node.painted.look.set(
    container === undefined ? look : { ...look, borderColor: undefined, borderWidth: undefined },
    (next, previous) => applyLook(view, next, previous, container),
  )
  if (container !== undefined) {
    paintBorders(node, container, borderPieces(style), look)
  }
  node.painted.layout.set(kind.layout(style, node), (next, previous) =>
    applyLayout(nitro().layout, layoutNode(view), next, previous),
  )
  kind.paint?.(node, drawn, style)
  // A label takes no touches unless it handles them, and `pointerEvents: "none"` takes them from
  // any view.
  node.painted.interactive.set(
    look.interactive && (tag !== "text" || node.gestures !== ""),
    (on) => {
      view.isUserInteractionEnabled = on
    },
  )
  node.painted.accessibility.set(
    accessibilityOf(node.props, isPressable(node), () => textIn(node)),
    (info) => nitro().kit.setAccessibility(view, info),
  )
  view.afterUpdate()
}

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

// The background: a tiled pattern, which HostKit draws as UIKit's background color, or a color.
function applyBackground(view: View, next: Look, previous: Look | undefined): void {
  const pattern = next.pattern
  if (pattern !== undefined) {
    const { tileWidth, tileHeight, colors, radii } = pattern
    nitro().kit.setRadialPattern(view, tileWidth, tileHeight, [...colors], [...radii])
    return
  }
  if (previous?.pattern !== undefined) {
    nitro().kit.setRadialPattern(view, 0, 0, [], [])
  }
  view.setBackgroundColor(next.background)
}

/** Sets on `view` what differs between `next` and `previous`, or all of `next` without one. */
function applyLook(
  view: View,
  next: Look,
  previous: Look | undefined,
  container: ContainerView | undefined,
): void {
  // A new view takes what its look sets; after that, what changed.
  const changed = <K extends keyof Look>(field: K) =>
    previous === undefined ? next[field] !== undefined : !equal(previous[field], next[field])
  if (changed("background") || changed("pattern")) {
    applyBackground(view, next, previous)
  }
  if (container !== undefined && changed("gradient")) {
    container.setBackgroundGradient(gradientFor(next.gradient))
  }
  if (container !== undefined && changed("shadows")) {
    container.setBoxShadows(next.shadows.map((shadow) => ({ ...shadow })))
  }
  if (changed("borderColor")) {
    view.setBorderColor(next.borderColor)
  }
  if (changed("borderWidth")) {
    view.borderWidth = next.borderWidth ?? 0
  }
  if (changed("cornerRadius")) {
    view.cornerRadius = next.cornerRadius
  }
  if (changed("cornerCurve")) {
    view.cornerCurve = next.cornerCurve
  }
  if (changed("opacity")) {
    view.opacity = next.opacity
  }
  if (changed("translate")) {
    view.setTranslation(next.translate[0], next.translate[1], 0)
  }
  if (changed("scale")) {
    view.setScale(next.scale[0], next.scale[1], 1)
  }
  if (changed("rotation")) {
    view.setRotation(next.rotation)
  }
  if (changed("clips")) {
    view.clipsToBounds = next.clips
  }
}

// The views that draw a container's border beneath its children: made, moved and taken away as
// its border changes.
function paintBorders(
  node: NitroNode,
  view: ContainerView,
  pieces: ReadonlyArray<BorderPiece>,
  look: Look,
): void {
  const wanted = new Set<string>(pieces.map((piece) => piece.name))
  for (const [name, border] of node.borders) {
    if (!wanted.has(name)) {
      removeView(view, border.view)
      node.borders.delete(name)
    }
  }
  for (const piece of pieces) {
    const border = node.borders.get(piece.name) ?? makeBorder(node, view, piece.name)
    const layout = layoutOf(piece.layout)
    applyLayout(nitro().layout, layoutNode(border.view), layout, border.layout)
    border.layout = layout
    if (piece.name === "frame") {
      border.view.borderWidth = piece.width
      border.view.setBorderColor(piece.color)
      border.view.cornerRadius = look.cornerRadius
      border.view.cornerCurve = look.cornerCurve
    }
    if (piece.name !== "frame") {
      border.view.setBackgroundColor(piece.color)
    }
    border.view.afterUpdate()
  }
}

function makeBorder(node: NitroNode, view: ContainerView, name: string) {
  const border = { view: Application.createView(), layout: undefined }
  border.view.isUserInteractionEnabled = false
  insertView(view, border.view, NitroNode.firstView(node.first))
  node.borders.set(name, border)
  return border
}

// A scroll grows and shrinks to fill its parent, as React Native's ScrollView does, unless its
// style says how it flexes. A horizontal one lays its content out in a row.
function scrollLayout(style: Style): Layout {
  const flexed = "flex" in style || "flexGrow" in style || "flexShrink" in style
  const layout = layoutOf(flexed ? style : { flexGrow: 1, flexShrink: 1, ...style }, true)
  return style["horizontal"] === true ? inRow(layout) : layout
}

// A scroll closes the keyboard on taps as `keyboardShouldPersistTaps` says, and with
// `automaticallyAdjustKeyboardInsets` keeps a focused input above the keyboard. Its insets are
// React Native's: none of its own. Its content view is laid out by `contentContainerStyle`.
function paintScroll(node: NitroNode, scroll: ScrollView): void {
  const props = node.props
  const insetBehavior = props["contentInsetAdjustmentBehavior"]
  const settings = {
    taps: keyboardTapsOf(props["keyboardShouldPersistTaps"]),
    avoidKeyboard: props["automaticallyAdjustKeyboardInsets"] === true,
    insetBehavior:
      insetBehavior === "automatic" ||
      insetBehavior === "scrollableAxes" ||
      insetBehavior === "always"
        ? insetBehavior
        : "never",
    verticalIndicator: props["showsVerticalScrollIndicator"] !== false,
    horizontalIndicator: props["showsHorizontalScrollIndicator"] !== false,
  } as const
  node.painted.scroll.set(settings, (next) => {
    nitro().kit.setScrollKeyboard(scroll, next.taps, next.avoidKeyboard)
    scroll.contentInsetAdjustmentBehavior = next.insetBehavior
    scroll.showsVerticalScrollIndicator = next.verticalIndicator
    scroll.showsHorizontalScrollIndicator = next.horizontalIndicator
  })
  node.painted.scrollPhases.set(scrollPhasesOf(node.events?.handlers ?? {}), (phases) =>
    nitro().kit.setScrollListener(
      scroll,
      [...phases],
      phases.length === 0
        ? undefined
        : ({ phase, ...payload }) => fire(node, scrollEvents[phase], payload),
    ),
  )
  const control = node.refreshControl
  node.painted.refresh.set(
    control === undefined ? undefined : refreshLookOf(control.props),
    (look) =>
      nitro().kit.setRefresh(scroll, look, look === undefined ? undefined : () => pulled(node)),
  )
  const content = node.content
  if (content !== undefined) {
    paintContent(node, content)
  }
}

// A pull shows the spinner on its own. The control's `refreshing` is the Model's, so the next
// paint sets it again, whatever the Model makes of the pull.
function pulled(scroll: NitroNode): void {
  const control = scroll.refreshControl
  if (control === undefined) {
    return
  }
  scroll.painted.refresh.forget()
  fire(control, "refresh", {})
}

function paintSwitch(node: NitroNode, view: ContainerView): void {
  node.painted.switchLook.set(switchLookOf(node.props), (look) => {
    node.control = nitro().kit.setSwitch(view, look, (on) => {
      // The switch shows the toggle at once. Its `value` is the Model's, so the next paint sets
      // it again, whatever the Model makes of the toggle.
      node.painted.switchLook.forget()
      fire(node, "change", { checked: on })
    })
  })
}

function paintImage(node: NitroNode, view: ImageView, style: Style): void {
  node.painted.resizeMode.set(resizeModeOf(style["resizeMode"]), (mode) => {
    view.resizeMode = mode
  })
  node.painted.tint.set(nativeColor(style["tintColor"]), (color) => view.setTintColor(color))
  node.painted.image.set(imageSourceOf(node.props["source"]), (source) =>
    showImage(node, view, source),
  )
}

// A scroll's content: laid out by `contentContainerStyle`, and never shrunk to the scroll's size.
function paintContent(node: NitroNode, content: View): void {
  const style = { flexShrink: 0, ...flatten(node.props["contentContainerStyle"]) }
  node.painted.contentLook.set(lookOf(style), (next, previous) =>
    applyLook(content, next, previous, undefined),
  )
  const layout = layoutOf(style)
  node.painted.contentLayout.set(
    node.props["horizontal"] === true ? inRow(layout) : layout,
    (next, previous) => applyLayout(nitro().layout, layoutNode(content), next, previous),
  )
  content.afterUpdate()
}

function paintText(node: NitroNode, view: RichText, style: Style): void {
  node.painted.text.set(
    textContentOf(node, style, node.props["numberOfLines"]),
    ({ runs, lineHeight, align, numberOfLines }) =>
      view.setContent([...runs], lineHeight, align, numberOfLines),
  )
}

function paintInput(node: NitroNode, input: TextInput, style: Style): void {
  const placeholder = node.props["placeholder"]
  node.painted.placeholder.set(
    typeof placeholder === "string" ? placeholder : undefined,
    (text) => {
      input.placeholder = text ?? ""
      // HostKit draws the placeholder with the input's look, so a new one takes the look again.
      node.painted.inputLook.forget()
    },
  )
  node.painted.inputLook.set(inputLookOf(style, node.props), (look) =>
    nitro().kit.setInputLook(input, look),
  )
  showValue(node, input)
}

/**
 * A controlled input shows its Model's value. Setting the text it already shows would move the
 * caret, so only a different one is set, and not reported back as the user's edit.
 */
export function showValue(node: NitroNode, input: TextInput): void {
  const value = node.input.value
  if (value === undefined || input.text === value) {
    return
  }
  node.input.muted = true
  input.setText(value)
  node.input.muted = false
}

// What the texts inside `node` say, each text element once, in order: a pressable's label.
function textIn(node: NitroNode): string | undefined {
  const texts: Array<string> = []
  for (const each of node.subtree()) {
    if (each.tag === "text" && each.parent?.textRoot === undefined && each.joinedText !== "") {
      texts.push(each.joinedText)
    }
  }
  return texts.length === 0 ? undefined : texts.join(" ")
}
