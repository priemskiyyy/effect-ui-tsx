import { Mount, Renderer } from "@effect/ui"
import { Effect } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"

// A whole feature in one file, using the parts of the JSX runtime the examples leave out.
const items = ["a", "b", "c"]
const showcaseModel = model({ count: 0, reversed: false, note: "", tag: "" })

export const showcaseController = controller(showcaseModel).actions(({ on, set, reset }) => ({
  increment: on({}, (state) => ({ ...state, count: state.count + 1 })),
  reverse: set("reversed"),
  note: set("note"),
  seen: set("tag"),
  forget: reset("note"),
}))

const Row = ({ label }: { label: string }) => (
  <li class={["row", label === "a" && "first"]}>
    <input name={label} />
  </li>
)
// Builder features that take more than text: a node handle, drag data and a DOM property.
const heading = Renderer.ref<HTMLHeadingElement>("heading")
// A mount runs against the element's own node once it is in the page.
const ReadTag = Mount.make("ReadTag", {}, (node: HTMLElement) => Effect.sync(() => node.tagName))

const Footer = () => <footer key="footer">{["Done", [" ", "reading"]]}</footer>

const ShowcaseView: View<typeof showcaseController> = ({ state, action }) => (
  <section
    id="showcase"
    style={{ color: "red" }}
    aria-busy={false}
    data-count={state.count}
    hidden={state.reversed}
    title={null}
  >
    <h1 style="margin: 0">
      {state.count} clicks{true}
    </h1>
    <ul>
      {(state.reversed ? items.toReversed() : items).map((label) => (
        <Row key={label} label={label} />
      ))}
    </ul>
    <a href="/elsewhere" onClick={[action.increment, { preventDefault: true }]}>
      Count
    </a>
    <button type="button" value="keep" disabled={false} onClick={action.reverse(!state.reversed)}>
      Reverse
    </button>
    <textarea
      value={state.note}
      onKeydown={({ key }) => (key === "Enter" ? action.note("entered") : undefined)}
    />
    <button type="reset" onClick={action.forget}>
      Forget
    </button>
    <details open={state.count > 0}>
      <summary>More</summary>
      {state.count > 1 && <p>many</p>}
    </details>
    <div attrs={{ "hx-get": "/more" }} popover={["manual", false]} inert />
    <svg viewBox="0 0 10 10">
      <circle cx="5" cy="5" r="4" />
    </svg>
    <p>{(host) => host.em("from the builder")}</p>
    <h2
      ref={heading}
      draggable={{ "text/plain": "heading" }}
      onMount={ReadTag().pipe(Mount.map((tag) => action.seen(tag)))}
    >
      Builder props
    </h2>
    <input type="checkbox" properties={{ indeterminate: true }} />
    <ol dropTarget={{ accepts: ["text/plain"] }} onDrop={action.seen("dropped")} />
    <fancy-note tone="warm" onDismissed={action.increment}>
      A custom element
    </fancy-note>
    <>
      <Footer />
    </>
  </section>
)

export const Showcase = component({
  name: "Showcase",
  controller: showcaseController,
  view: ShowcaseView,
})
