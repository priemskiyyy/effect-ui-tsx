import { Schema } from "effect"
import { component, controller, model, type ViewProps } from "effect-ui-tsx"
import type { filterController } from "../../examples/filter-field/controller/filterController"
import { filterModel } from "../../examples/filter-field/model/model"
import { FilterFieldView } from "../../examples/filter-field/view/FilterFieldView"
import { preferencesController } from "../../examples/preferences/controller/preferencesController"

controller(filterModel).actions(({ set, reset }) => ({
  // @ts-expect-error Only fields declared by this model are selectable.
  missing: set("count"),
  clear: reset("text"),
}))
controller(filterModel).actions(({ reset }) => ({
  // @ts-expect-error Effect UI reserves this name on its message table.
  match: reset("text"),
}))

type Props = ViewProps<typeof filterController>
declare const props: Props
props.action.changeText("query")
// @ts-expect-error A text action cannot carry a number.
props.action.changeText(42)
// @ts-expect-error A missing handler must be reported at its use.
props.action.missing()

const fields = {
  request: Schema.Union([
    Schema.TaggedStruct("Idle", {}),
    Schema.TaggedStruct("Ready", { text: Schema.String }),
  ]),
}
const request = model({ request: { _tag: "Idle" } }, fields)
controller(request).actions(({ set }) => ({ replace: set("request") }))
// @ts-expect-error The Ready variant carries text.
model({ request: { _tag: "Ready" } }, fields)

component({
  name: "Mismatched",
  controller: preferencesController,
  // @ts-expect-error A view belongs to the controller it was written for.
  view: FilterFieldView,
})
