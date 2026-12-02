import { model } from "effect-ui-tsx/native"

/** The cards to sort, in the order they are dealt. */
export const cards = [
  {
    id: 1,
    tag: "launch",
    title: "Record the demo",
    text: "Thirty seconds, one take, on a real phone.",
  },
  {
    id: 2,
    tag: "docs",
    title: "Write the README",
    text: "Install, a counter, and where to go next.",
  },
  {
    id: 3,
    tag: "launch",
    title: "Post the thread",
    text: "The demo first, then the code that made it.",
  },
  {
    id: 4,
    tag: "chore",
    title: "Fix the flaky test",
    text: "It passes on the third try. That is not a pass.",
  },
] as const

export type Card = (typeof cards)[number]

/** How far a card goes before letting go sorts it, in points, and how fast a flick must be. */
export const sortAt = 96
const flickAt = 0.6

/** The side a released card goes to: 1 to ship, -1 for later, 0 to spring back into the deck. */
export function sortedTo(dx: number, vx: number) {
  if (Math.abs(dx) >= sortAt) {
    return Math.sign(dx)
  }
  if (Math.abs(vx) >= flickAt) {
    return Math.sign(vx)
  }
  return 0
}

// Which card is on top, whether a finger holds it, and where the sorted ones went. `leaving` is
// the side the top card is flying off to, and 0 while it is in the deck. The drag itself is not
// state: the card follows the finger on the UI thread, with no render.
export const deckModel = model({
  index: 0,
  held: false,
  leaving: 0,
  shipped: 0,
  later: 0,
})
