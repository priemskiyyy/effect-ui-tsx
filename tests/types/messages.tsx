import { Schema } from "effect"
import { controller, model, type ViewProps } from "effect-ui-tsx"
import type { JSX } from "effect-ui-tsx/jsx-runtime"
import type { filterController } from "../../examples/filter-field/controller/filterController"

declare const mixed: string | number
declare const mode: "idle" | "ready"
model({ mode })
// @ts-expect-error One initial primitive cannot describe both runtime kinds.
model({ mixed })
declare const varying: { mixed: string } | { mixed: number }
// @ts-expect-error A union of default objects still needs a schema for its mixed field.
model(varying)
const explicit = model({ mixed }, { mixed: Schema.Union([Schema.String, Schema.Number]) })
controller(explicit).actions(({ set }) => ({ replace: set("mixed") }))

declare const actions: ViewProps<typeof filterController>["action"]
type Click = NonNullable<JSX.IntrinsicElements["button"]["onClick"]>
export const valid: Click = actions.clear
// @ts-expect-error Handwritten objects cannot produce a feature action.
export const invalid: Click = () => ({ _tag: "changeText", value: 42 })

export const elements = (
  <>
    <a href="/notes" target="_blank" onClick={[actions.clear, { preventDefault: true }]}>
      Notes
    </a>
    <textarea onKeydown={({ key }) => (key === "Enter" ? actions.clear() : undefined)} />
    <ul>
      {["a", "b"].map((item) => (
        <li key={item} class={["row", item === "a" && "first"]} style={{ color: "red" }}>
          {item}
        </li>
      ))}
    </ul>
    <svg viewBox="0 0 10 10">
      <circle cx="5" cy="5" r="4" />
    </svg>
    <output opacity="0.5" translate="no" />
    {/* @ts-expect-error A misspelled event is not an attribute. */}
    <button onClik={actions.clear} />
    {/* @ts-expect-error Effect UI names the event keydown, so the prop is onKeydown. */}
    <input onKeyDown={actions.clear} />
    {/* @ts-expect-error The attribute is class, as in HTML. */}
    <p className="note" />
    {/* @ts-expect-error The attribute is for, as in HTML. */}
    <label htmlFor="name" />
    <circle stroke-width="2" fill-opacity="0.5" />
    {/* @ts-expect-error SVG spells the attribute stroke-width. */}
    <circle strokeWidth="2" />
    <fancy-note onDismissed={actions.clear} tone="warm" />
    {/* @ts-expect-error A div has no submit event. */}
    <div onSubmit={() => actions.clear()} />
    {/* @ts-expect-error The input payload carries a string value. */}
    <input onInput={({ value }) => actions.changeText(value.length)} />
    {/* @ts-expect-error A void element takes no children. */}
    <input>text</input>
    {/* @ts-expect-error A checkbox state is a boolean. */}
    <input checked="yes" />
    {/* @ts-expect-error Intrinsic elements come from the Effect UI vocabulary. */}
    <blink />
  </>
)
