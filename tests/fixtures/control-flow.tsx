import { component, controller, model, type View } from "effect-ui-tsx"
import type { JSX } from "effect-ui-tsx/jsx-runtime"

// Views written with the language's own control flow, as a React author would write them.
const flowController = controller(model({ step: 0, items: 1 })).actions(({ on }) => ({
  next: on({}, (state) => ({ ...state, step: state.step + 1 })),
  grow: on({}, (state) => ({ ...state, items: state.items + 1 })),
}))

// if, else, early returns and a switch. One branch renders nothing.
function Status({ step }: { step: number }) {
  if (step === 0) {
    return <p id="status">idle</p>
  }
  if (step === 1) {
    return <strong id="status">one</strong>
  } else if (step === 2) {
    return "two"
  }
  switch (step) {
    case 3:
      return <em id="status">three</em>
    default:
      return null
  }
}

// A loop that collects elements, returned through a fragment.
function Rows({ count }: { count: number }) {
  const rows: JSX.Element[] = []
  const shared = { class: "row" }
  // A key after a spread compiles to createElement instead of jsx.
  for (let index = 0; index < count; index++) {
    rows.push(
      <li {...shared} key={index}>
        {index}
      </li>,
    )
  }
  return <>{rows}</>
}

// A tag chosen at run time, and children passed through.
function Heading({ level, children }: { level: 1 | 2; children?: JSX.Child }) {
  const Tag = level === 1 ? "h1" : "h2"
  return <Tag>{children}</Tag>
}

const FlowView: View<typeof flowController> = ({ state, action }) => {
  // The root itself may change with the state.
  if (state.step > 4) {
    return <p id="done">done</p>
  }
  const attributes = state.step > 0 ? { disabled: true, title: "locked" } : {}
  return (
    <section>
      <Heading level={state.step > 0 ? 2 : 1}>Flow</Heading>
      <div id="status-slot">
        <Status step={state.step} />
      </div>
      <ul>
        <Rows count={state.items} />
      </ul>
      <div id="mixed">
        {Array.from({ length: state.items }, (_, index) => (
          <span>{index}</span>
        ))}
        <input name="sibling" />
      </div>
      {state.step > 0 && <p id="and">and</p>}
      {state.step > 1 ? <p id="ternary">yes</p> : <i id="ternary">no</i>}
      <p id="falsy">
        {null}
        {undefined}
        {false}
        {0}
        {""}
        {state.step || "zero"}
        {state.items > 1 ? `, ${state.items} items` : ", one item"}
      </p>
      <input name="spread" {...attributes} />
      <button type="button" id="next" onClick={action.next}>
        Next
      </button>
      <button type="button" id="grow" onClick={action.grow}>
        Grow
      </button>
      <footer {...attributes} key="footer">
        {state.step} of {5}
      </footer>
    </section>
  )
}

export const Flow = component({ name: "Flow", controller: flowController, view: FlowView })
