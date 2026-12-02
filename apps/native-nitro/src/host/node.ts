import type { Layout } from "./layout.ts"
import type { Look } from "./look.ts"
import { layoutApi, layoutNode, type Animator, type View } from "./nitro.ts"

// A node of the tree Effect UI renders: an element of the native element set or a raw string,
// and the NitroUI view that draws it. Children are a linked list, as the renderer walks them with
// `nextOf`, and each insert is mirrored into NitroUI's view tree and Starlight's layout tree.

/** The elements this host draws: Effect UI's native element set, and the kit's safe area. */
export const elements = ["view", "scroll", "text", "input", "safeArea"] as const
export type Element = (typeof elements)[number]
export type Tag = Element | "#text" | "#root"

export const isElement = (tag: string): tag is Element => elements.includes(tag as Element)

/** An element's handlers, as `setEvents` hands them over. */
export interface Events {
  readonly handlers: Readonly<Record<string, unknown>>
  readonly dispatch: (event: string, handler: any, payload: unknown) => boolean
  readonly options: Readonly<Record<string, object>>
}

/** One animated style key, as the kit's `Animation.style` sets it. */
export interface AnimatedValue {
  readonly value: unknown
  readonly transition: unknown
  readonly from: unknown
}

/** What the host last set on a node's views, so the next commit sets only what changed. */
export interface Applied {
  layout?: Layout
  contentLayout?: Layout
  look?: Look
  contentLook?: Look
  /** These are keys of what HostKit was last given, so a commit calls it only on a change. */
  text?: string
  accessibility?: string
  inputLook?: string
  pattern?: string
  scroll?: string
  placeholder?: string
}

export class NitroNode {
  parent: NitroNode | undefined
  first: NitroNode | undefined
  last: NitroNode | undefined
  prev: NitroNode | undefined
  next: NitroNode | undefined
  /** The view that draws this node. A raw string and a text inside a text have none. */
  view: View | undefined
  /** A scroll's content view, which holds its children. */
  content: View | undefined
  props: Record<string, unknown> = {}
  /** A raw string's text. */
  text = ""
  events: Events | undefined
  applied: Applied = {}
  /** Held down by a finger: the press style shows. */
  pressed = false
  /** The value a controlled input shows, or `undefined` when uncontrolled. */
  value: string | undefined
  /** Releases gesture recognizers and listeners when the node goes. */
  cleanups: Array<() => void> = []
  /** Which recognizers its view has, as `gestureKey` names them. */
  gestures = ""
  /** Set while the host itself sets an input's text, so the edit isn't reported back. */
  muted = false
  /**
   * The kit's `Animation.style` spec; the values its views show, which `Animation.set` may have
   * moved; and the targets the last render or transition set.
   */
  animation: Readonly<Record<string, AnimatedValue>> | undefined
  animated: Record<string, unknown> = {}
  targets: Record<string, unknown> = {}
  /** The animation running on its views, stopped where it is when another takes over. */
  animator: Animator | undefined
  /** The name `Animation.named` gave it, so `Animation.set` finds it. */
  name: string | undefined
  /** Counts the node's animations, so only the latest reports its end. */
  animationRun: number | undefined
  /** The views that draw its border beneath its children, by piece (see borders.ts). */
  borders = new Map<string, { readonly view: View; layout: Layout | undefined }>()

  constructor(
    readonly tag: Tag,
    /** Props fixed at creation, such as an input's `multiline`. */
    readonly initial: Readonly<Record<string, unknown>> = {},
  ) {}

  /** Where its children's views go: a scroll's content view, or its own view. */
  get container(): View | undefined {
    return this.content ?? this.view
  }

  /** The text element whose label shows this node's text: the outermost text around it. */
  get textRoot(): NitroNode | undefined {
    let root = this.tag === "text" ? (this as NitroNode) : undefined
    for (let node = this.parent; node !== undefined; node = node.parent) {
      if (node.tag === "text") {
        root = node
      }
    }
    return root
  }

  /** Every string inside it, joined, as its label shows them. */
  get joinedText(): string {
    let text = ""
    for (let child = this.first; child !== undefined; child = child.next) {
      text += child.tag === "#text" ? child.text : child.joinedText
    }
    return text
  }

  /** This node and every node inside it. */
  *subtree(): Generator<NitroNode> {
    yield this
    for (let child = this.first; child !== undefined; child = child.next) {
      yield* child.subtree()
    }
  }
}

/** Links `node` into `parent`'s children before `ref`, or last. */
export function link(parent: NitroNode, node: NitroNode, ref: NitroNode | undefined): void {
  const prev = ref === undefined ? parent.last : ref.prev
  node.parent = parent
  node.prev = prev
  node.next = ref
  if (prev === undefined) {
    parent.first = node
  }
  if (prev !== undefined) {
    prev.next = node
  }
  if (ref === undefined) {
    parent.last = node
  }
  if (ref !== undefined) {
    ref.prev = node
  }
}

/** Unlinks `node` from its parent's children. */
export function unlink(node: NitroNode): void {
  const parent = node.parent
  if (parent === undefined) {
    return
  }
  if (node.prev === undefined) {
    parent.first = node.next
  }
  if (node.prev !== undefined) {
    node.prev.next = node.next
  }
  if (node.next === undefined) {
    parent.last = node.prev
  }
  if (node.next !== undefined) {
    node.next.prev = node.prev
  }
  node.parent = node.prev = node.next = undefined
}

// The first view after `ref` among its siblings, so a view goes in before it.
function viewAfter(ref: NitroNode | undefined): View | undefined {
  for (let node = ref; node !== undefined; node = node.next) {
    if (node.view !== undefined) {
      return node.view
    }
  }
  return undefined
}

/** Puts `node`'s view into `parent`'s, before the view of `ref` or a later sibling. */
export function attach(parent: View, node: NitroNode, ref: NitroNode | undefined): void {
  const view = node.view
  if (view === undefined) {
    return
  }
  const api = layoutApi()
  const before = viewAfter(ref)
  if (before === undefined) {
    parent.appendChild(view)
    api.NLAppendChild(layoutNode(parent), layoutNode(view))
    return
  }
  parent.insertBefore(view, before)
  api.NLInsertBefore(layoutNode(parent), layoutNode(view), layoutNode(before))
}

/** Takes `node`'s view out of `parent`'s. */
export function detach(parent: View, node: NitroNode): void {
  const view = node.view
  if (view === undefined) {
    return
  }
  parent.removeChild(view)
  layoutApi().NLRemoveChild(layoutNode(parent), layoutNode(view))
}
