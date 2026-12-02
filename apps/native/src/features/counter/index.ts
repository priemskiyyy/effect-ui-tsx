import { component } from "effect-ui-tsx/native"
import { counterController } from "./controller.ts"
import { CounterView } from "./CounterView.tsx"

export { counterSource } from "./source.ts"

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})
