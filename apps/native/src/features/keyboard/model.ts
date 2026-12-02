import { model } from "effect-ui-tsx/native"

/** The keyboard as it last reported itself, 0 high while it is hidden, and what was typed. */
export const keyboardModel = model({ height: 0, duration: 0, note: "" })
