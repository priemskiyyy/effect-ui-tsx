import { Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import { Counter } from "../../examples/counter"

// A headless component: it owns behaviour and state, and leaves the markup to whoever uses it.
const DisclosureMessage = UiSchema.TaggedEnum({ Toggled: {} })
export const Disclosure = Html.component({
  name: "Disclosure",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: DisclosureMessage,
}).make({
  init: () => ({ open: false }),
  update: ($) => ({ open: !$.model.open }),
  parts: (p, model) => ({
    open: model.open,
    trigger: p.part("button", (button) =>
      button
        .attr("aria-expanded", model.open ? "true" : "false")
        .on("click", DisclosureMessage.Toggled()),
    ),
  }),
})

// A component loaded from a chunk of its own the first time it is shown.
export const LazyCounter = Component.lazy("LazyCounter", () =>
  import("../../examples/counter").then((loaded) => loaded.Counter),
)

const kindsController = controller(model({ tab: "kept" })).actions(({ set }) => ({
  show: set("tab"),
}))

const KindsView: View<typeof kindsController> = ({ state, action }) => (
  <main>
    {/* The view of a headless component is this feature's own markup, built from its parts. */}
    <Disclosure
      key="details"
      view={(disclosure) => (
        <section>
          <button type="button" id="trigger" apply={disclosure.trigger}>
            Details
          </button>
          {disclosure.open && <p id="details">Shown by the component, drawn by its user</p>}
          {/* A list applies several parts to one element. */}
          <button type="button" id="again" apply={[disclosure.trigger]}>
            Toggle again
          </button>
        </section>
      )}
    />
    <LazyCounter key="lazy" fallback={() => <p id="loading">Loading</p>} />
    <nav>
      {["kept", "plain", "none"].map((tab) => (
        <button key={tab} type="button" id={`tab-${tab}`} onClick={action.show(tab)}>
          {tab}
        </button>
      ))}
    </nav>
    {/* A kept child is found as it was left. A plain one starts over. */}
    <div id="kept">{state.tab === "kept" && <Counter key="kept" keepAlive />}</div>
    <div id="plain">{state.tab === "plain" && <Counter key="plain" />}</div>
  </main>
)

export const Kinds = component({ name: "Kinds", controller: kindsController, view: KindsView })

// A feature that keeps its draft out of the browser's history.
const loginController = controller(model({ email: "", password: "" }))
  .restore((state) => ({ ...state, password: "" }))
  .actions(({ set }) => ({ setEmail: set("email"), setPassword: set("password") }))
const LoginView: View<typeof loginController> = ({ state, action }) => (
  <form>
    <input name="email" value={state.email} onInput={({ value }) => action.setEmail(value)} />
    <input
      name="password"
      type="password"
      value={state.password}
      onInput={({ value }) => action.setPassword(value)}
    />
  </form>
)
export const Login = component({ name: "Login", controller: loginController, view: LoginView })
