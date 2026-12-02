import { applyNode, type Insets } from "./apply.ts"
import type { AnimatedValue, NitroNode } from "./node.ts"
import { motionOf, type Motion } from "./motion.ts"
import { Curve } from "./nitro.ts"

// The kit's `Animation.style` on NitroUI. The kit gives an element an `animation` prop: for each
// style key, the value to animate to, its transition, and where to start. Each commit that
// changes a target sets the node's views inside a UIKit animator, so the frames run natively.

/** Records the kit's `animation` prop on `node`. */
export function setAnimation(node: NitroNode, value: unknown): void {
  node.animation =
    typeof value === "object" && value !== null
      ? (value as Readonly<Record<string, AnimatedValue>>)
      : undefined
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Sets `node`'s views, animating the style keys whose targets changed since the last commit. */
export function commitNode(node: NitroNode, insets: Insets): void {
  const spec = node.animation ?? {}
  const shown = node.animated
  let motion: Motion = { _tag: "Immediate" }
  for (const key of Object.keys(shown)) {
    if (!(key in spec)) {
      delete shown[key]
    }
  }
  for (const [key, { value, transition, from }] of Object.entries(spec)) {
    if (key in shown && same(shown[key], value)) {
      continue
    }
    // A key seen for the first time starts at `from`, if the kit gave one.
    if (!(key in shown) && from !== undefined) {
      shown[key] = from
      applyNode(node, insets, shown)
    }
    const first = !(key in shown)
    shown[key] = value
    if (!first && motion._tag === "Immediate") {
      motion = motionOf(transition)
    }
  }
  const view = node.view
  if (motion._tag === "Immediate" || view === undefined) {
    applyNode(node, insets, shown)
    return
  }
  const apply = () => applyNode(node, insets, shown)
  if (motion._tag === "Spring") {
    view.animateSpring(motion.duration, motion.dampingRatio, apply).startAnimation()
    return
  }
  view.animate(motion.duration, Curve.EaseInOut, apply).startAnimation(motion.delay)
}
