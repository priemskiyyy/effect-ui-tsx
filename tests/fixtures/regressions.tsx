import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import type { JSX } from "effect-ui-tsx/jsx-runtime"

// A hand-written child whose event is named like a member of every event table.
const BellMessage = UiSchema.TaggedEnum({ Pressed: {} })
const BellEvents = UiSchema.TaggedEnum({ Check: {} })
export const Bell = Html.component({
  name: "Bell",
  model: Schema.Struct({}),
  message: BellMessage,
  events: BellEvents,
}).make({
  init: () => ({}),
  update: ($) => $.emit(BellEvents.Check()),
  view: (h) => h.button.attr("class", "bell").on("click", BellMessage.Pressed()).children("Ring"),
})

const casesController = controller(model({ count: 0, checks: 0 }))
  .props({ start: Schema.Number })
  .init(({ start }) => ({ count: start, checks: 0 }))
  .actions(({ on, reset }) => ({
    increment: on({}, (state) => ({ ...state, count: state.count + 1 })),
    // The count goes back to what the props gave it, not to the model's own zero.
    restart: reset("count"),
    noteCheck: on({}, (state) => ({ ...state, checks: state.checks + 1 })),
  }))

// A view that passes its own children on through a spread.
const Item = (props: { children?: JSX.Child; title: string }) => <li {...props} key="item" />
// A function view whose root has a key of its own.
const Row = ({ label }: { label: string }) => <li key="row">{label}</li>

const CasesView: View<typeof casesController> = ({ state, action }) => (
  <main>
    <output>{state.count}</output>
    <button type="button" id="increment" onClick={action.increment}>
      Add
    </button>
    <button type="button" id="restart" onClick={action.restart}>
      Restart
    </button>
    {/* An event without a handler is ignored. One with a handler arrives. */}
    <Bell key="silent" />
    <Bell key="heard" onCheck={() => action.noteCheck()} />
    <fancy-note id="note" class="warm" style="color: red" open onfolded={action.increment}>
      Custom
    </fancy-note>
    <ul id="items">
      <Item title="spread">kept</Item>
    </ul>
    <ul id="rows">
      {["a", "b"].map((label) => (
        <Row key={label} label={label} />
      ))}
    </ul>
    <input id="started" defaultValue="start" />
    <input id="boxed" type="checkbox" defaultChecked />
    <p id="nested">{() => <b>from a function child</b>}</p>
    {/* Elements with nothing on them, or only attributes that are left out. */}
    <p id="empty">
      <span />
      <svg>
        <path />
      </svg>
      <i class={undefined} />
    </p>
    <span id="checks">{state.checks}</span>
  </main>
)

export const Cases = component({ name: "Cases", controller: casesController, view: CasesView })
