import { Component, Renderer, UiStruct, Validation } from "@effect/ui"
import {
  Canvas,
  HtmlCommand,
  HtmlFiles,
  HtmlKeyboard,
  HtmlSubscription,
  Markdown,
  MarkdownParser,
} from "@effect/ui/html"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"

// Effect UI's own helpers, used from a feature as they are.
const Signup = Validation.make({ name: { required: "A name is required" } })
const nameField = Renderer.ref<HTMLInputElement>("name")
const notes = MarkdownParser.parseMarkdown("# Notes\n\nA *short* paragraph.")

const helpersController = controller(
  model(
    { count: 0, form: Signup.init({ name: "" }) },
    { count: Schema.Number, form: Signup.State },
  ),
)
  .actions(({ on }) => ({
    // UiStruct.evolve changes some fields and keeps the rest.
    bump: on({}, (state) => UiStruct.evolve(state, { count: (count) => count + 1 })),
    // A form's validation state lives in the model, and its helpers are pure.
    typeName: on({ value: Schema.String }, (state, { value }) => ({
      ...state,
      form: Signup.change(state.form, "name", value),
    })),
    submit: on({}, (state) => ({ ...state, form: Signup.submit(state.form) })),
    // A command that needs an element takes the same ref the view puts on it.
    // A command that opens the browser's file picker. The test compiles it and does not run it.
    pickFile: on({}, (state) => state).run(() => HtmlFiles.pick(() => Component.noop)),
    focusName: on({}, (state) => state).run(() =>
      HtmlCommand.focus(nameField, () => Component.noop),
    ),
  }))
  .subscriptions(({ action }) => [
    // A table of keyboard shortcuts for the whole page.
    HtmlSubscription.onDocument(
      "keydown",
      HtmlKeyboard.shortcuts([{ key: "b", message: action.bump() }]),
    ),
  ])

const HelpersView: View<typeof helpersController> = ({ state, action }) => (
  <main>
    <output>{state.count}</output>
    <form onSubmit={action.submit}>
      <input
        name="name"
        ref={nameField}
        value={state.form.values.name}
        onInput={({ value }) => action.typeName({ value })}
      />
      <p id="errors">
        {state.form.submitted && !Signup.passes(state.form, "name") ? "invalid" : "fine"}
      </p>
    </form>
    <button type="button" id="focus" onClick={action.focusName}>
      Focus
    </button>
    {/* A view helper that takes the host is a function child. */}
    <article>{(host) => Markdown.view(host, notes)}</article>
    <figure>
      {(host) =>
        Canvas.view(host, {
          width: 20,
          height: 10,
          shapes: [Canvas.Rect({ x: 0, y: 0, width: 20, height: 10, fill: "#111" })],
        })
      }
    </figure>
  </main>
)

export const Helpers = component({
  name: "Helpers",
  controller: helpersController,
  view: HelpersView,
})
