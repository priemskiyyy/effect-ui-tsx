import { Curve } from "../nitro.ts"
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
    node.motion = { spec, shown: {}, targets: {}, animators: [], runs: 0 }
    return
  }
  node.motion.spec = spec
}

const immediate: Transition = { _tag: "Immediate" }

/** Style keys that change together, with the transition they change with. */
interface Group {
  readonly transition: Transition
  readonly style: Record<string, unknown>
}

// Adds `key`'s change to the group of its transition, as each key may have its own.
function join(groups: Array<Group>, transition: Transition, key: string, value: unknown): void {
  const group = groups.find((each) => equal(each.transition, transition))
  if (group !== undefined) {
    group.style[key] = value
    return
  }
  groups.push({ transition, style: { [key]: value } })
}

/**
 * Sets `node`'s views, animating the style keys whose targets changed since the last commit, each
 * with its own transition.
 */
export function commitMotion(node: NitroNode): void {
  const motion = node.motion
  if (motion === undefined) {
    paint(node)
    return
  }
  const { spec, shown, targets } = motion
  for (const key of Object.keys(shown)) {
    if (!(key in spec)) {
      delete shown[key]
      delete targets[key]
    }
  }
  const groups: Array<Group> = []
  for (const [key, { value, transition: given, from }] of Object.entries(spec)) {
    if (key in targets && equal(targets[key], value)) {
      continue
    }
    // A key seen for the first time starts at `from`, if the kit gave one, and shows at once
    // without.
    if (!(key in shown) && from !== undefined) {
      stop(node, motion)
      shown[key] = from
      paint(node)
    }
    targets[key] = value
    join(groups, key in shown ? motionOf(given) : immediate, key, value)
  }
  run(node, motion, groups, groups.length > 0)
}

/**
 * Shows `style` on `node` with no render. Without a transition the values show at once and the
 * targets stay; with one they animate there, become the targets, and `animationEnd` follows.
 * Only keys the node animates are set.
 */
function show(node: NitroNode, style: Style, given: unknown): void {
  const motion = node.motion
  if (motion === undefined || node.disposed) {
    return
  }
  const next: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(style)) {
    const animated = motion.spec[key]
    if (animated === undefined) {
      continue
    }
    next[key] =
      key === "transform" ? mergeTransform(motion.shown[key] ?? animated.value, value) : value
    if (given !== undefined) {
      motion.targets[key] = next[key]
    }
  }
  if (Object.keys(next).length === 0) {
    return
  }
  const transition = given === undefined ? immediate : motionOf(given)
  run(node, motion, [{ transition, style: next }], given !== undefined)
}

// Paints what `node` shows now: each group of keys in an animator of its own, then the keys that
// show at once. UIKit adds the animations up, and a paint sets only what changed, so each animator
// moves its own keys. The end is reported once the longest has run.
function run(
  node: NitroNode,
  motion: Motion,
  groups: ReadonlyArray<Group>,
  reportsEnd: boolean,
): void {
  const view = node.view
  // A render that leaves every target as it was leaves the running animations alone.
  if (groups.length > 0) {
    stop(node, motion)
  }
  const now: Record<string, unknown> = {}
  let seconds = 0
  for (const { transition, style } of groups) {
    if (transition._tag === "Immediate" || view === undefined) {
      Object.assign(now, style)
      continue
    }
    Object.assign(motion.shown, style)
    const frame = () => paint(node)
    if (transition._tag === "Spring") {
      const animator = view.animateSpring(transition.duration, transition.dampingRatio, frame)
      animator.startAnimation()
      motion.animators.push(animator)
      seconds = Math.max(seconds, transition.duration)
      continue
    }
    const animator = view.animate(transition.duration, Curve.EaseInOut, frame)
    animator.startAnimation(transition.delay)
    motion.animators.push(animator)
    seconds = Math.max(seconds, transition.delay + transition.duration)
  }
  Object.assign(motion.shown, now)
  paint(node)
  if (reportsEnd) {
    ended(node, motion, seconds)
  }
}

// Stops the node's running animations where they are on screen. Its views no longer show what the
// host last set on them, so the next paint sets all of its look again.
function stop(node: NitroNode, motion: Motion): void {
  if (motion.animators.length === 0) {
    return
  }
  for (const animator of motion.animators.splice(0)) {
    animator.stopAnimation(true)
  }
  node.painted.look.forget()
}

/** Stops `node`'s animations, as it leaves the tree. */
export function stopMotion(node: NitroNode): void {
  if (node.motion !== undefined) {
    stop(node, node.motion)
  }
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
export function rename(node: NitroNode, name: unknown): void {
  const previous = shows.get(node)
  if (node.name !== undefined && previous !== undefined && named.get(node.name) === previous) {
    named.delete(node.name)
  }
  node.name = typeof name === "string" ? name : undefined
  if (node.name === undefined) {
    shows.delete(node)
    return
  }
  const next: Show = (style, transition) => show(node, style, transition)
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
