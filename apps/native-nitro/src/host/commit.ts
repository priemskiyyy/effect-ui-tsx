import { Curve, layoutNode, nitro } from "../nitro.ts"
import { equal } from "../style/values.ts"
import { commitMotion } from "./animation.ts"
import { fire } from "./events.ts"
import { wire, type Surface } from "./gestures.ts"
import type { NitroNode } from "./node.ts"

// A host's work between renders. The renderer changes nodes, and the host notes which need their
// views set and which may need new recognizers. A commit, at the end of the renderer's flush, sets
// those views, then solves the layout of the whole tree once and tells `layout` handlers of the
// frames that moved.

export interface Commits {
  /** Sets `node`'s views at the next commit. */
  readonly repaint: (node: NitroNode) => void
  /** Gives `node` the recognizers its handlers need at the next commit. */
  readonly rewire: (node: NitroNode) => void
  /** Reports `node`'s frame to its `layout` handler as it changes, or stops. */
  readonly measure: (node: NitroNode, measured: boolean) => void
  /** Forgets `node`, which has left the tree. */
  readonly forget: (node: NitroNode) => void
  readonly commit: () => void
  /** Lays the tree out again, once, at the end of the current task. */
  readonly requestLayout: () => void
  /** Animates the layouts of the next moment over `seconds`, as the keyboard slides. */
  readonly easeLayouts: (seconds: number) => void
}

// How long after the keyboard moves its layouts ease: the app follows it in a render or two.
const easingWindow = 300

interface Frame {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export function makeCommits(surface: Surface): Commits {
  const repainted = new Set<NitroNode>()
  const rewired = new Set<NitroNode>()
  const measured = new Map<NitroNode, Frame | undefined>()
  let easing: { readonly seconds: number; readonly until: number } | undefined

  const layout = () => {
    const { root } = surface
    const api = nitro().layout
    const node = layoutNode(root)
    const frame = root.getFrame()
    api.NLSolve(node, frame.width, frame.height)
    const ease = easing !== undefined && Date.now() < easing.until ? easing : undefined
    if (ease === undefined) {
      api.NLApplyLayout(node)
    }
    if (ease !== undefined) {
      root.animate(ease.seconds, Curve.EaseOut, () => api.NLApplyLayout(node)).startAnimation()
    }
    for (const [node, last] of measured) {
      const view = node.view
      if (view === undefined || node.disposed) {
        continue
      }
      const { x, y, width, height } = view.getFrame()
      const next = { x, y, width, height }
      if (!equal(last, next)) {
        measured.set(node, next)
        fire(node, "layout", { layout: next })
      }
    }
  }

  let layoutRequested = false
  const requestLayout = () => {
    if (layoutRequested) {
      return
    }
    layoutRequested = true
    queueMicrotask(() => {
      layoutRequested = false
      layout()
    })
  }

  const commit = () => {
    // A node gets its recognizers once it has a view: a text gets one when it is placed.
    for (const node of rewired) {
      if (node.view === undefined) {
        continue
      }
      rewired.delete(node)
      // Whether it is pressable changes what it is to VoiceOver and UI tests.
      if (wire(node, surface)) {
        repainted.add(node)
      }
    }
    const insets = surface.insets()
    for (const node of repainted) {
      if (!node.disposed) {
        commitMotion(node, insets)
      }
    }
    repainted.clear()
    layout()
  }

  return {
    repaint: (node) => repainted.add(node),
    rewire: (node) => rewired.add(node),
    measure: (node, on) => {
      if (on && !measured.has(node)) {
        measured.set(node, undefined)
      }
      if (!on) {
        measured.delete(node)
      }
    },
    forget: (node) => {
      repainted.delete(node)
      rewired.delete(node)
      measured.delete(node)
    },
    commit,
    requestLayout,
    easeLayouts: (seconds) => {
      easing = { seconds, until: Date.now() + easingWindow }
    },
  }
}
