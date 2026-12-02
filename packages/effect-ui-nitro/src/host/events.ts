import type { NitroNode } from "./node.ts"

// A node's handlers, as the renderer set them: running one, and reading the options the kit gave
// with it, such as `pressIn`'s `pressedStyle`.

export const pressEvents = ["press", "pressIn", "pressOut", "longPress"] as const
export const panEvents = ["pan", "panStart", "panEnd", "panCancel"] as const

/** Runs `node`'s handler for `event`, if it has one and is still in the tree. */
export function fire(node: NitroNode, event: string, payload: unknown): boolean {
  const events = node.events
  const handler = events?.handlers[event]
  return (
    !node.disposed &&
    handler !== undefined &&
    events !== undefined &&
    events.dispatch(event, handler, payload)
  )
}

/** Whether `node` handles any of `events`. */
export const handles = (node: NitroNode, events: ReadonlyArray<string>): boolean =>
  events.some((event) => node.events?.handlers[event] !== undefined)

/** Whether `node` handles presses, as the kit's `Pressable` does. */
export const isPressable = (node: NitroNode): boolean => handles(node, pressEvents)

/** One of the options the kit gave with `event`'s handler. */
export const optionOf = (node: NitroNode, event: string, name: string): unknown =>
  (node.events?.options[event] as Readonly<Record<string, unknown>> | undefined)?.[name]
