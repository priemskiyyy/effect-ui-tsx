import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import { Facts } from "../../examples/facts/module"

// Hand-written children: one that takes markup in named slots, and one that can fail.
export const Panel = Html.component({
  name: "Panel",
  model: Schema.Struct({}),
  message: UiSchema.TaggedEnum({}),
  slots: ["title", "body"],
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.section(h.header(h.slots.title), h.div(h.slots.body)),
})

export const Fragile = Html.component({
  name: "Fragile",
  props: Schema.Struct({ broken: Schema.Boolean }),
  model: Schema.Struct({}),
  message: UiSchema.TaggedEnum({}),
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    if (h.props.broken) {
      throw new Error("The fragile child broke")
    }
    return h.p.attr("id", "fragile").children("working")
  },
})

const boardController = controller(model({ clicks: 0, broken: false, failures: 0 })).actions(
  ({ on, set }) => ({
    click: on({}, (state) => ({ ...state, clicks: state.clicks + 1 })),
    setBroken: set("broken"),
    noteFailure: on({}, (state) => ({ ...state, failures: state.failures + 1 })),
  }),
)

const BoardView: View<typeof boardController> = ({ state, action }) => (
  <main>
    {/* Slot content is this view's own: it reads this state and sends these actions. */}
    <Panel
      key="panel"
      slots={{
        title: <h3>Clicked {state.clicks} times</h3>,
        body: (
          <button type="button" id="click" onClick={action.click}>
            Click
          </button>
        ),
      }}
    />
    <Panel key="empty" />
    {/* The key changes with the prop, so a repaired child mounts again. */}
    <Fragile
      key={state.broken ? "broken" : "working"}
      broken={state.broken}
      fallback={() => <p id="fallback">unavailable</p>}
      onFailure={() => action.noteFailure()}
    />
    <button type="button" id="break" onClick={action.setBroken(!state.broken)}>
      Toggle
    </button>
    <output>{state.failures}</output>
  </main>
)

export const Board = component({ name: "Board", controller: boardController, view: BoardView })

// A feature that embeds one whose Layer it does not provide. The requirement becomes its own.
const hostController = controller(model({ visits: 0 }))
  .components({ Facts })
  .actions(({ on }) => ({ visit: on({}, ({ visits }) => ({ visits: visits + 1 })) }))
const HostView: View<typeof hostController> = ({ state, action, components }) => (
  <article>
    <button type="button" onClick={action.visit}>
      {state.visits}
    </button>
    <components.Facts key="facts" />
  </article>
)
export const Host = component({ name: "Host", controller: hostController, view: HostView })
export { GetFact } from "../../examples/facts/GetFact"
