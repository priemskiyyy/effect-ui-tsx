import { component, controller, model, type View } from "effect-ui-tsx/native"

const counterModel = model({ count: 0 })

const counterController = controller(counterModel).actions(({ on, reset }) => ({
  increment: on({}, (state) => ({ count: state.count + 1 })),
  restart: reset("count"),
}))

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <view style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16 }}>
    <text testID="count" style={{ fontSize: 64, fontWeight: "bold" }}>
      {state.count}
    </text>
    <view testID="increment" onPress={action.increment()} style={{ padding: 12, borderWidth: 1 }}>
      <text>Increment</text>
    </view>
  </view>
)

export const App = component({ name: "App", controller: counterController, view: CounterView })
