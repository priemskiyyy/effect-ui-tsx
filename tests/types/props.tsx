import type { Component } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Schema } from "effect"
import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx"
import { Counter } from "../../examples/counter"
import { FilterField } from "../../examples/filter-field/module"

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

// A feature without props or events has none on its component.
export type CounterHasNoProps = Assert<Equal<Component.Props<typeof Counter>, {}>>
export type CounterHasNoEvents = Assert<Equal<Component.Events<typeof Counter>, never>>

// Props reach the view, the transitions, the initial state, the events and the commands.
const field = controller(model({ text: "" }))
  .props({ placeholder: Schema.String, initialText: Schema.String })
  .events({ changed: { text: Schema.String }, cleared: {} })
  .init((props) => ({ text: props.initialText }))
  .actions(({ set, reset, on }) => ({
    changeText: set("text").emit("changed", (next) => ({ text: next.text })),
    clear: reset("text")
      .emit("cleared", () => ({}))
      .emit("changed", (next, _message, props) =>
        props.placeholder ? { text: next.text } : undefined,
      ),
    append: on({ suffix: Schema.String }, (state, { suffix }, props) => ({
      text: state.text + suffix + props.placeholder.length,
    })),
  }))
const FieldView: View<typeof field> = ({ state, action, props }) => (
  <input
    placeholder={props.placeholder}
    value={state.text}
    onInput={({ value }) => action.changeText(value)}
  />
)
const Field = component({ name: "Field", controller: field, view: FieldView })
export type FieldProps = Assert<
  Equal<
    Component.Props<typeof Field>,
    { readonly placeholder: string; readonly initialText: string }
  >
>
type FieldEvents = Component.Events<typeof Field>
export type FieldEmitsText = Assert<
  Extract<FieldEvents, { _tag: "changed" }> extends { text: string } ? true : false
>
export type FieldEmitsTwo = Assert<Equal<FieldEvents["_tag"], "changed" | "cleared">>
export type FieldAction = Assert<
  Equal<
    Parameters<ViewProps<typeof field>["action"]["append"]>,
    [payload: { readonly suffix: string }]
  >
>
// A transition of a feature with props takes them as its third argument.
field.operations.append.update({ text: "" }, { suffix: "!" }, { placeholder: "", initialText: "" })
// @ts-expect-error The props are required here.
field.operations.append.update({ text: "" }, { suffix: "!" })

controller(model({ text: "" }))
  .events({ changed: { text: Schema.String } })
  .actions(({ set }) => ({
    // @ts-expect-error The controller declares no such event.
    a: set("text").emit("missing", () => ({})),
    // @ts-expect-error The event carries a string.
    b: set("text").emit("changed", () => ({ text: 1 })),
    // @ts-expect-error Props are empty unless declared.
    c: set("text").emit("changed", (_next, _message, props) => ({ text: props.placeholder })),
  }))
// @ts-expect-error Effect UI reserves this name on its event table.
controller(model({ text: "" })).events({ match: {} })
// @ts-expect-error The initial state must be the model's.
controller(model({ text: "" })).init(() => ({ text: 1 }))

// A parent's props and event handlers are checked against the child.
const page = controller(model({ query: "" })).actions(({ set }) => ({ filter: set("query") }))
export const PageView: View<typeof page> = ({ action }) => (
  <main>
    {(host) =>
      FilterField(host, {
        key: "filter",
        props: { placeholder: "Type to filter" },
        onEmit: { changed: ({ text }) => action.filter(text) },
      })
    }
    {(host) =>
      // @ts-expect-error The child requires its props.
      FilterField(host, { key: "bare" })
    }
    {(host) =>
      FilterField(host, {
        key: "typo",
        props: { placeholder: "" },
        // @ts-expect-error The child emits no such event.
        onEmit: { renamed: () => action.filter("") },
      })
    }
  </main>
)
declare const element: HTMLElement
export const mounted = BrowserHost.mount(FilterField, { placeholder: "x" }, element)
// @ts-expect-error Mounting needs the props too.
export const bare = BrowserHost.mount(FilterField, {}, element)
