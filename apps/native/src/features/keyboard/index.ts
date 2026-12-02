import { component } from "effect-ui-tsx/native"
import { keyboardController } from "./controller.ts"
import { KeyboardView } from "./KeyboardView.tsx"

export const KeyboardDemo = component({
  name: "KeyboardDemo",
  controller: keyboardController,
  view: KeyboardView,
})
