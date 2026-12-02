import { Curve, type EdgeInsets } from "../nitro.ts"
import { mergeTransform, motionOf, type Motion as Transition } from "../style/motion.ts"
import { equal, type Style } from "../style/values.ts"
import { fire } from "./events.ts"
import type { AnimatedKey, Motion, NitroNode } from "./node.ts"
import { paint } from "./paint.ts"

// The kit's `Animation.style` and `Animation.set` on NitroUI. The kit gives an element an
// `animation` prop: for each style key, the value to animate to, its transition, and where to
// start. A commit that changes a target animates the node's views to it inside a UIKit animator,
// so the frames run natively. `set` shows values on a named node at once, with no render, and a
// render that leaves a target as it was leaves what `set` shows.

/** Records the kit's `animation` prop on `node`. */
export function setAnimation(node: NitroNode, value: unknown): void {
  const spec =
    typeof value === "object" && value !== null
      ? (value as Readonly<Record<string, AnimatedKey>>)
      : undefined
  if (spec === undefined) {
    node.motion = undefined
    return
  }
  if (node.motion === undefined) {
    node.motion = { spec, shown: {}, targets: {}, animator: undefined, runs: 0 }
    return
  }
  node.motion.spec = spec
}

const immediate: Transition = { _tag: "Immediate" }

/** Sets `node`'s views, animating the style keys whose targets changed since the last commit. */
export function commitMotion(node: NitroNode, insets: EdgeInsets): void {
  const motion = node.motion
  if (motion === undefined) {
    paint(node, insets)
    return
  }
  const { spec, shown, targets } = motion
  for (const key of Object.keys(shown)) {
    if (!(key in spec)) {
      delete shown[key]
      delete targets[key]
    }
  }
  let transition = immediate
  let changed = false
  for (const [key, { value, transition: given, from }] of Object.entries(spec)) {
    if (key in targets && equal(targets[key], value)) {
      continue
    }
    // A key seen for the first time starts at `from`, if the kit gave one, and shows at once
    // without.
    if (!(key in shown) && from !== undefined) {
      stop(node, motion)
      shown[key] = from
      paint(node, insets)
    }
    const first = !(key in shown)
    targets[key] = value
    shown[key] = value
    changed = true
    if (!first && transition._tag === "Immediate") {
      transition = motionOf(given)
    }
  }
  run(node, motion, insets, transition, changed, changed)
}

/**
 * Shows `style` on `node` with no render. Without a transition the values show at once and the
 * targets stay; with one they animate there, become the targets, and `animationEnd` follows.
 * Only keys the node animates are set.
 */
function show(node: NitroNode, insets: EdgeInsets, style: Style, given: unknown): void {
  const motion = node.motion
  if (motion === undefined || node.disposed) {
    return
  }
  let changed = false
  for (const [key, value] of Object.entries(style)) {
    const animated = motion.spec[key]
    if (animated === undefined) {
      continue
    }
    const next =
      key === "transform" ? mergeTransform(motion.shown[key] ?? animated.value, value) : value
    motion.shown[key] = next
    if (given !== undefined) {
      motion.targets[key] = next
    }
    changed = true
  }
  if (changed) {
    run(
      node,
      motion,
      insets,
      given === undefined ? immediate : motionOf(given),
      true,
      given !== undefined,
    )
  }
}

// Paints what `node` shows now, at once or in an animator, and reports the end.
function run(
  node: NitroNode,
  motion: Motion,
  insets: EdgeInsets,
  transition: Transition,
  changed: boolean,
  reportsEnd: boolean,
): void {
  const view = node.view
  if (transition._tag === "Immediate" || view === undefined) {
    // A render that leaves every target as it was leaves a running animation alone.
    if (changed) {
      stop(node, motion)
    }
    paint(node, insets)
    if (reportsEnd) {
      ended(node, motion, 0)
    }
    return
  }
  stop(node, motion)
  const frame = () => paint(node, insets)
  if (transition._tag === "Spring") {
    motion.animator = view.animateSpring(transition.duration, transition.dampingRatio, frame)
    motion.animator.startAnimation()
    ended(node, motion, transition.duration)
    return
  }
  motion.animator = view.animate(transition.duration, Curve.EaseInOut, frame)
  motion.animator.startAnimation(transition.delay)
  ended(node, motion, transition.delay + transition.duration)
}

// Stops the node's running animation where it is on screen. Its views no longer show what the
// host last set on them, so the next paint sets all of its look again.
function stop(node: NitroNode, motion: Motion): void {
  const animator = motion.animator
  if (animator === undefined) {
    return
  }
  motion.animator = undefined
  animator.stopAnimation(true)
  node.painted.look.forget()
}

// Reports `animationEnd` once the animation has had its time, as the kit does on Fabric. NitroUI's
// animators don't say when they finish, so the host times it; a later change before then reports
// its own end instead.
function ended(node: NitroNode, motion: Motion, seconds: number): void {
  if (node.events?.handlers["animationEnd"] === undefined) {
    return
  }
  const run = ++motion.runs
  setTimeout(() => {
    if (motion.runs === run) {
      fire(node, "animationEnd", {})
    }
  }, seconds * 1000)
}

// The names the kit's `Animation.named` gives, for `Animation.set`. The kit's own `set` finds a
// name among the props Fabric's host records; here each host records the names of its nodes as it
// sets their `animationName` prop. Names are the app's, across its windows, as on Fabric.

type Show = (style: Style, transition: unknown) => void

const named = new Map<string, Show>()
const shows = new WeakMap<NitroNode, Show>()

/** Gives `node` the name `Animation.named` gave it, or takes its name away with `undefined`. */
export function rename(node: NitroNode, name: unknown, insets: () => EdgeInsets): void {
  const previous = shows.get(node)
  if (node.name !== undefined && previous !== undefined && named.get(node.name) === previous) {
    named.delete(node.name)
  }
  node.name = typeof name === "string" ? name : undefined
  if (node.name === undefined) {
    shows.delete(node)
    return
  }
  const next: Show = (style, transition) => show(node, insets(), style, transition)
  shows.set(node, next)
  named.set(node.name, next)
}

/**
 * The kit's `Animation.set`: shows `style` on the node named `name`, with no render. Without a
 * transition it shows at once and the targets stay; with one it animates there, the values become
 * the targets, and `animationEnd` follows. Only keys the node animates are set.
 */
export function set(name: string, style: object, transition?: unknown): void {
  named.get(name)?.(style as Style, transition)
}
