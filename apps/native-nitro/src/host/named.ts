// The nodes the kit's `Animation.named` names, for `Animation.set` to move with no render. The kit
// keeps its own names for React Native's Fabric, which it fills from that host's props; on
// NitroUI the host registers each name here as it sets the `animationName` prop.

/** Shows a style on a named node, at once or with a transition. */
export type Show = (style: Readonly<Record<string, unknown>>, transition: unknown) => void

const shows = new Map<string, Show>()

/** Gives `name` to the node `show` draws on, in place of any node that had it. */
export function nameNode(name: string, show: Show): void {
  shows.set(name, show)
}

/** Takes `name` away, if `show`'s node still has it. */
export function unnameNode(name: string, show: Show): void {
  if (shows.get(name) === show) {
    shows.delete(name)
  }
}

/**
 * The kit's `Animation.set`: shows `style` on the node named `name`, with no render. Without a
 * transition it shows at once and the targets stay; with one it animates there, the values become
 * the targets, and `animationEnd` follows. Only keys the node animates are set.
 */
export function set(name: string, style: object, transition?: unknown): void {
  shows.get(name)?.(style as Readonly<Record<string, unknown>>, transition)
}
