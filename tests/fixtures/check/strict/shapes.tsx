import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import { Counter } from "../../../../examples/counter"
import { Panel } from "../../../../examples/panel/module"

// JSX in every shape a view may take, which the checker reads as tsc does: no error in any of them.
const shapes = controller(
  model(
    { items: [] as ReadonlyArray<string>, on: false, text: "" },
    { items: Schema.Array(Schema.String), on: Schema.Boolean, text: Schema.String },
  ),
).actions(({ set }) => ({ setOn: set("on"), setText: set("text") }))

const List = <T,>({ items, show }: { items: ReadonlyArray<T>; show: (item: T) => string }) => (
  <ul>
    {items.map((item, index) => (
      <li key={index}>{show(item)}</li>
    ))}
  </ul>
)

const Icon = () => (
  <svg viewBox="0 0 10 10" aria-hidden="true">
    <path d="M0 0 L10 10" stroke="currentColor" />
  </svg>
)

const ShapesView: View<typeof shapes> = ({ state, action }) => {
  const extra = { title: "More", "aria-label": "more" }
  const label = (prefix: string) => (
    <b>
      {prefix}: {state.text}
    </b>
  )
  return (
    <section class={`shapes ${state.on ? "on" : ""}`}>
      {/* A comment child. */}
      <p>&amp; &lt; &#169; {"{braces}"} &nbsp;</p>
      <button /* an inline comment */ type="button" {...extra} onClick={action.setOn(!state.on)}>
        <Icon />
        Toggle
      </button>
      <input disabled value={state.text} onInput={({ value }) => action.setText(value.trim())} />
      {state.on ? <p>On</p> : state.text !== "" && <p>{label("Text")}</p>}
      <List items={state.items} show={(item) => item.toUpperCase()} />
      <List<string> items={state.items} show={(item) => item} />
      <Panel key="panel" slots={{ title: <span>Title</span> }}>
        <Counter key="counter" />
        {state.items.length > 0 && <List items={[1, 2]} show={String} />}
      </Panel>
      {(() => {
        const inner = <em>inner</em>
        return inner
      })()}
      <>
        <p>a</p>
        <p
          title="multi
line"
        >
          b
        </p>
      </>
    </section>
  )
}

export const Shapes = component({ name: "Shapes", controller: shapes, view: ShapesView })
