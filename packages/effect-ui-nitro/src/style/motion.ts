// How the kit's animation transitions run on NitroUI: a timed curve or a UIKit spring, with the
// duration and damping that match the kit's own frames and spring physics.

/** How a change animates, as NitroUI's `animate` and `animateSpring` take it. */
export type Motion =
  | { readonly _tag: "Immediate" }
  | { readonly _tag: "Timing"; readonly duration: number; readonly delay: number }
  | { readonly _tag: "Spring"; readonly duration: number; readonly dampingRatio: number }

const frame = 1 / 60

/** The motion of one of the kit's transitions: `Animation.timing`, `spring` or `immediate`. */
export function motionOf(transition: unknown): Motion {
  const config = (transition as { readonly config?: Record<string, unknown> } | undefined)?.config
  if (
    config?.["type"] === "frames" &&
    Array.isArray(config["frames"]) &&
    config["frames"].length > 0
  ) {
    // The kit samples the curve once a frame, after a frame of 0 for each frame of delay.
    const frames = config["frames"] as ReadonlyArray<number>
    const lead = frames.findIndex((value) => value !== 0)
    const delay = Math.max(0, lead - 1) * frame
    return { _tag: "Timing", duration: (frames.length - 1) * frame - delay, delay }
  }
  if (config?.["type"] === "spring") {
    const stiffness = Number(config["stiffness"] ?? 230.2)
    const damping = Number(config["damping"] ?? 22)
    const mass = Number(config["mass"] ?? 1)
    const natural = Math.sqrt(stiffness / mass)
    const dampingRatio = Math.min(1, damping / (2 * Math.sqrt(stiffness * mass)))
    // A spring settles within about four time constants.
    const duration = Math.min(2, Math.max(0.2, 4 / (dampingRatio * natural)))
    return { _tag: "Spring", duration, dampingRatio }
  }
  return { _tag: "Immediate" }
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
