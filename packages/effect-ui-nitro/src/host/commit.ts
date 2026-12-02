import { Curve, layoutNode, nitro, type View } from "../nitro.ts"
import { equal } from "../style/values.ts"
import { commitMotion } from "./animation.ts"
import { fire } from "./events.ts"
import { wire, type Surface } from "./gestures.ts"
import type { NitroNode } from "./node.ts"

// A host's work between renders. The renderer changes nodes, and the host notes which need their
// views set and which may need new recognizers. A commit, at the end of the renderer's flush, sets
// those views, then solves the layout of the whole tree once and tells `layout` handlers of the
// frames that moved, and `contentSizeChange` handlers of the scroll contents that grew or shrank.

export interface Commits {
  /** Sets `node`'s views at the next commit. */
  readonly repaint: (node: NitroNode) => void
  /** Gives `node` the recognizers its handlers need at the next commit. */
  readonly rewire: (node: NitroNode) => void
  /**
   * Reports `node`'s frame to its `layout` handler as it changes, and a scroll's content size to
   * its `contentSizeChange` handler, as its handlers ask.
   */
  readonly measure: (node: NitroNode) => void
  /** Forgets `node`, which has left the tree. */
  readonly forget: (node: NitroNode) => void
  readonly commit: () => void
  /** Lays the tree out again, once, at the end of the current task. */
  readonly requestLayout: () => void
  /** Lays out `root` with the window's root, as a modal's view controller holds one. */
  readonly addRoot: (root: View) => void
  readonly removeRoot: (root: View) => void
  /** Runs `f` at the end of the next commit, once the tree is laid out. */
  readonly afterCommit: (f: () => void) => void
  /** Animates the layouts of the next moment over `seconds`, as the keyboard slides. */
  readonly easeLayouts: (seconds: number) => void
}

/** Repaints the safe areas under `root`, as the insets of the controller it's in change. */
export function insetsChanged(root: NitroNode, commits: Commits): void {
  for (const node of root.subtree()) {
    if (node.tag === "safeArea") {
      commits.repaint(node)
    }
  }
  commits.commit()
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
  const sized = new Map<NitroNode, Frame | undefined>()
  const roots = new Set<View>()
  const after: Array<() => void> = []
  let easing: { readonly seconds: number; readonly until: number } | undefined

  // Solves one root's layout at its size, and applies it, eased while the keyboard moves.
  const solve = (root: View) => {
    const api = nitro().layout
    const node = layoutNode(root)
    const frame = root.getFrame()
    api.NLSolve(node, frame.width, frame.height)
    const ease = easing !== undefined && Date.now() < easing.until ? easing : undefined
    if (ease === undefined) {
      api.NLApplyLayout(node)
      return
    }
    root.animate(ease.seconds, Curve.EaseOut, () => api.NLApplyLayout(node)).startAnimation()
  }

  const layout = () => {
    solve(surface.root)
    for (const root of roots) {
      solve(root)
    }
    report(
      measured,
      (node) => node.view,
      (node, { x, y, width, height }) => fire(node, "layout", { layout: { x, y, width, height } }),
    )
    report(
      sized,
      (node) => node.content,
      (node, { width, height }) => fire(node, "contentSizeChange", { width, height }),
    )
  }

  // Tells each node whose view's frame moved since it was last told.
  const report = (
    told: Map<NitroNode, Frame | undefined>,
    viewOf: (node: NitroNode) => View | undefined,
    tell: (node: NitroNode, frame: Frame) => void,
  ) => {
    for (const [node, last] of told) {
      const view = viewOf(node)
      if (view === undefined || node.disposed) {
        continue
      }
      const { x, y, width, height } = view.getFrame()
      const next = { x, y, width, height }
      if (!equal(last, next)) {
        told.set(node, next)
        tell(node, next)
      }
    }
  }

  const watch = (told: Map<NitroNode, Frame | undefined>, node: NitroNode, on: boolean) => {
    if (on && !told.has(node)) {
      told.set(node, undefined)
    }
    if (!on) {
      told.delete(node)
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
    for (const node of repainted) {
      if (!node.disposed) {
        commitMotion(node)
      }
    }
    repainted.clear()
    layout()
    for (const f of after.splice(0)) {
      f()
    }
  }

  return {
    repaint: (node) => repainted.add(node),
    rewire: (node) => rewired.add(node),
    measure: (node) => {
      const handlers = node.events?.handlers ?? {}
      watch(measured, node, handlers["layout"] !== undefined)
      watch(sized, node, handlers["contentSizeChange"] !== undefined)
    },
    forget: (node) => {
      repainted.delete(node)
      rewired.delete(node)
      measured.delete(node)
      sized.delete(node)
    },
    commit,
    requestLayout,
    addRoot: (root) => {
      roots.add(root)
    },
    removeRoot: (root) => {
      roots.delete(root)
    },
    afterCommit: (f) => {
      after.push(f)
    },
    easeLayouts: (seconds) => {
      easing = { seconds, until: Date.now() + easingWindow }
    },
  }
}
