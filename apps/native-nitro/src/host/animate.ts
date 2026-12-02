import { applyNode, type Insets } from "./apply.ts"
import { fire } from "./gestures.ts"
import { motionOf, type Motion } from "./motion.ts"
import type { AnimatedValue, NitroNode } from "./node.ts"
import { Curve } from "./nitro.ts"

// The kit's `Animation.style` and `Animation.set` on NitroUI. The kit gives an element an
// `animation` prop: for each style key, the value to animate to, its transition, and where to
// start. A commit that changes a target animates the node's views to it inside a UIKit animator,
// so the frames run natively. `set` shows values on a named node at once, with no render, and a
// render that leaves a target as it was leaves what `set` shows.

type Style = Readonly<Record<string, unknown>>

/** Records the kit's `animation` prop on `node`. */
export function setAnimation(node: NitroNode, value: unknown): void {
  node.animation =
    typeof value === "object" && value !== null
      ? (value as Readonly<Record<string, AnimatedValue>>)
      : undefined
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const immediate: Motion = { _tag: "Immediate" }

/** Sets `node`'s views, animating the style keys whose targets changed since the last commit. */
export function commitNode(node: NitroNode, insets: Insets): void {
  const spec = node.animation ?? {}
  const shown = node.animated
  const targets = node.targets
  for (const key of Object.keys(shown)) {
    if (!(key in spec)) {
      delete shown[key]
      delete targets[key]
    }
  }
  let motion = immediate
  let changed = false
  for (const [key, { value, transition, from }] of Object.entries(spec)) {
    if (key in targets && same(targets[key], value)) {
      continue
    }
    // A key seen for the first time starts at `from`, if the kit gave one, and shows at once
    // without.
    if (!(key in shown) && from !== undefined) {
      stop(node)
      shown[key] = from
      applyNode(node, insets, shown)
    }
    const first = !(key in shown)
    targets[key] = value
    shown[key] = value
    changed = true
    if (!first && motion._tag === "Immediate") {
      motion = motionOf(transition)
    }
  }
  run(node, insets, motion, changed)
}

/**
 * Shows `style` on `node` with no render. Without a transition the values show at once and the
 * targets stay; with one they animate there, become the targets, and `animationEnd` follows.
 * Only keys the node animates are set.
 */
export function setNamed(node: NitroNode, insets: Insets, style: Style, transition: unknown): void {
  const spec = node.animation ?? {}
  const shown = node.animated
  let changed = false
  for (const [key, value] of Object.entries(style)) {
    const animated = spec[key]
    if (animated === undefined) {
      continue
    }
    const next = key === "transform" ? mergeTransform(shown[key] ?? animated.value, value) : value
    shown[key] = next
    if (transition !== undefined) {
      node.targets[key] = next
    }
    changed = true
  }
  if (!changed) {
    return
  }
  run(
    node,
    insets,
    transition === undefined ? immediate : motionOf(transition),
    true,
    transition !== undefined,
  )
}

/**
 * A transform list with `next`'s numbers in place of `current`'s, item by item, as the kit
 * updates a transform's leaves by position.
 */
export function mergeTransform(current: unknown, next: unknown): unknown {
  if (!Array.isArray(next)) {
    return current
  }
  if (!Array.isArray(current)) {
    return next
  }
  return current.map((item: object, index) =>
    index < next.length ? { ...item, ...(next[index] as object) } : item,
  )
}

// Applies what `node` shows now, at once or in an animator, and reports the end.
function run(
  node: NitroNode,
  insets: Insets,
  motion: Motion,
  changed: boolean,
  reportsEnd = changed,
): void {
  const view = node.view
  if (motion._tag === "Immediate" || view === undefined) {
    // A render that leaves every target as it was leaves a running animation alone.
    if (changed) {
      stop(node)
    }
    applyNode(node, insets, node.animated)
    if (reportsEnd) {
      ended(node, 0)
    }
    return
  }
  stop(node)
  const apply = () => applyNode(node, insets, node.animated)
  if (motion._tag === "Spring") {
    node.animator = view.animateSpring(motion.duration, motion.dampingRatio, apply)
    node.animator.startAnimation()
    ended(node, motion.duration)
    return
  }
  node.animator = view.animate(motion.duration, Curve.EaseInOut, apply)
  node.animator.startAnimation(motion.delay)
  ended(node, motion.delay + motion.duration)
}

// Stops the node's running animation where it is on screen. What the host last set on its views
// for the animated keys is no longer what they show, so the next apply sets them again.
function stop(node: NitroNode): void {
  const animator = node.animator
  if (animator === undefined) {
    return
  }
  node.animator = undefined
  animator.stopAnimation(true)
  const look = node.applied.look
  if (look !== undefined) {
    node.applied.look = {
      ...look,
      opacity: Number.NaN,
      translate: [Number.NaN, Number.NaN],
      scale: [Number.NaN, Number.NaN],
      rotation: Number.NaN,
    }
  }
}

// Reports `animationEnd` once the animation has had its time, as the kit does on Fabric. NitroUI's
// animators don't call back when they finish, so the host counts the time itself; a later change
// before then reports its own end instead.
function ended(node: NitroNode, seconds: number): void {
  if (node.events?.handlers["animationEnd"] === undefined) {
    return
  }
  const run = (node.animationRun ?? 0) + 1
  node.animationRun = run
  setTimeout(() => {
    if (node.animationRun === run) {
      fire(node, "animationEnd", {})
    }
  }, seconds * 1000)
}
