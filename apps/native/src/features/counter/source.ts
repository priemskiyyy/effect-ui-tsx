/** The counter as the README shows it, without the styles. The code window shows this. */
export const counterSource = `import { component, controller, model, type View } from "effect-ui-tsx/native"
import { Pressable } from "effect-ui-tsx/native/kit"

const counterModel = model({ count: 0 })

const counterController = controller(counterModel).actions(({ on, reset }) => ({
  increment: on({}, (state) => ({ count: state.count + 1 })),
  restart: reset("count"),
}))

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <view>
    <Pressable onPress={action.increment}>
      <text>Clicked {state.count} times</text>
    </Pressable>
    <Pressable disabled={state.count === 0} onPress={action.restart}>
      <text>Restart</text>
    </Pressable>
  </view>
)

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})`
