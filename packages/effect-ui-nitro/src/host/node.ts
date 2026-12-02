import type * as Renderer from "@effect/ui/Renderer"
import type { Animator, ControlSize, EdgeInsets, View, ViewController } from "../nitro.ts"
import type { Layout } from "../style/layout.ts"
import { Painted } from "./painted.ts"

// A node of the tree Effect UI renders: an element of the native element set, a raw string, or
// the window's root. Its children are a linked list, as the renderer walks them with `nextOf`.

/**
 * The elements this host draws with a view of their own: Effect UI's native element set, and the
 * kit's safe area, image, switch, spinner and modal.
 */
export const elements = [
  "view",
  "scroll",
  "text",
  "input",
  "safeArea",
  "image",
  "switch",
  "activityIndicator",
  "modal",
] as const
export type Element = (typeof elements)[number]
/**
 * A node's tag. The kit's `RefreshControl` has no view: it gives the scroll view it's in a
 * pull-to-refresh control.
 */
export type Tag = Element | "refreshControl" | "#text" | "#root"

export const isElement = (tag: string): tag is Element => elements.includes(tag as Element)

/** An element's handlers, as the renderer's `setEvents` hands them over. */
export interface Events {
  readonly handlers: Readonly<Record<string, unknown>>
  readonly dispatch: Renderer.Dispatch
  readonly options: Readonly<Record<string, object>>
}

/** One style key the kit's `Animation.style` animates: where to, how, and where from. */
export interface AnimatedKey {
  readonly value: unknown
  readonly transition: unknown
  readonly from: unknown
}

/** A node's animated style, as the kit's `Animation.style` and `Animation.set` drive it. */
export interface Motion {
  /** The kit's `animation` prop: each animated key's target and transition. */
  spec: Readonly<Record<string, AnimatedKey>>
  /** What its views show for each key, which `Animation.set` may have moved. */
  readonly shown: Record<string, unknown>
  /** What the last render or transition aimed each key at. */
  readonly targets: Record<string, unknown>
  /** The animations running on its views, one for each transition, stopped where they are when others take over. */
  readonly animators: Array<Animator>
  /** Counts its animations, so only the latest reports `animationEnd`. */
  runs: number
}

/** A text input's controlled value. */
export interface Input {
  /** The value its Model gives it, or undefined when it is uncontrolled. */
  value: string | undefined
  /** Set while the host itself sets its text, so the change isn't reported as the user's. */
  muted: boolean
}

/** A view that draws part of a container's border, beneath its children (see paint.ts). */
export interface BorderView {
  readonly view: View
  layout: Layout | undefined
}

export class NitroNode {
  readonly tag: Tag
  /** Props fixed when it was made, such as an input's `multiline`. */
  readonly initial: Readonly<Record<string, unknown>>
  parent: NitroNode | undefined
  first: NitroNode | undefined
  last: NitroNode | undefined
  prev: NitroNode | undefined
  next: NitroNode | undefined

  /** The view that draws it. A raw string, and a text inside a text, have none. */
  view: View | undefined
  /** A scroll's content view, which holds its children's views. */
  content: View | undefined
  props: Record<string, unknown> = {}
  /** A raw string's text. */
  text = ""
  events: Events | undefined
  /** Out of the tree for good: callbacks that arrive late leave it alone. */
  disposed = false
  /** Releases its listeners when it goes. */
  readonly cleanups: Array<() => void> = []

  /** What the host last set on its views, so a commit sets only what changed. */
  readonly painted = new Painted()
  /** The recognizers its handlers need, as `gestureKey` names them. */
  gestures = ""
  /** Held down by a finger, so its press style shows. */
  pressed = false
  /** Its animated style, once the kit animates it. */
  motion: Motion | undefined
  /** The name `Animation.named` gave it, which `Animation.set` finds it by. */
  name: string | undefined
  /** An input's controlled value. */
  readonly input: Input = { value: undefined, muted: false }
  /** The views that draw its border beneath its children, by piece. */
  readonly borders = new Map<string, BorderView>()
  /** A switch's own size, as UIKit draws it. */
  control: ControlSize | undefined
  /** Counts an image's loads, so only the latest shows. */
  loads = 0
  /** The view controller a root, or a modal, lays its content out in. */
  controller: ViewController | undefined

  constructor(tag: Tag, initial: Readonly<Record<string, unknown>> = {}) {
    this.tag = tag
    this.initial = initial
  }

  /** Where its children's views go: a scroll's content view, else its own view. */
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

  /** The safe area of the window or the modal this node is in, in points from each edge. */
  get safeArea(): EdgeInsets {
    if (this.controller !== undefined) {
      return this.controller.view.safeAreaInsets
    }
    return this.parent?.safeArea ?? { top: 0, left: 0, bottom: 0, right: 0 }
  }

  /** The pull-to-refresh control among a scroll's children. */
  get refreshControl(): NitroNode | undefined {
    for (let child = this.first; child !== undefined; child = child.next) {
      if (child.tag === "refreshControl") {
        return child
      }
    }
    return undefined
  }

  /** This node and every node inside it. */
  *subtree(): Generator<NitroNode> {
    yield this
    for (let child = this.first; child !== undefined; child = child.next) {
      yield* child.subtree()
    }
  }

  /** The view it puts in its parent's view. A modal's view is in a view controller of its own. */
  get placed(): View | undefined {
    return this.tag === "modal" ? undefined : this.view
  }

  /** The first view placed among `from` and the siblings after it. */
  static firstView(from: NitroNode | undefined): View | undefined {
    for (let node = from; node !== undefined; node = node.next) {
      if (node.placed !== undefined) {
        return node.placed
      }
    }
    return undefined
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
