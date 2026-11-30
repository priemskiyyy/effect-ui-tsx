import { component, controller, model, type View } from "effect-ui-tsx"

// A whole feature in one file. The other examples split the same four parts into a folder.
const counterModel = model({ count: 0 })

const counterController = controller(counterModel).actions(({ on, reset }) => ({
  increment: on({}, (state) => ({ count: state.count + 1 })),
  restart: reset("count"),
}))

const CounterView: View<typeof counterController> = ({ state, action }) => (
  <div>
    <button type="button" onClick={action.increment}>
      Clicked {state.count} times
    </button>
    <button type="button" disabled={state.count === 0} onClick={action.restart}>
      Restart
    </button>
  </div>
)

export const Counter = component({
  name: "Counter",
  controller: counterController,
  view: CounterView,
})
