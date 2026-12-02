import { layoutNode, nitro, type View } from "../nitro.ts"

// NitroUI keeps two trees: its views, and its layout engine's nodes. A view goes into both
// together, in the same place, so the layout engine lays out what UIKit shows.

/** Puts `view` into `parent`, before `before` or last. */
export function insertView(parent: View, view: View, before: View | undefined): void {
  const { layout } = nitro()
  if (before === undefined) {
    parent.appendChild(view)
    layout.NLAppendChild(layoutNode(parent), layoutNode(view))
    return
  }
  parent.insertBefore(view, before)
  layout.NLInsertBefore(layoutNode(parent), layoutNode(view), layoutNode(before))
}

/** Takes `view` out of `parent`. */
export function removeView(parent: View, view: View): void {
  parent.removeChild(view)
  nitro().layout.NLRemoveChild(layoutNode(parent), layoutNode(view))
}
