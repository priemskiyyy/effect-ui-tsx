import { Component } from "@effect/ui"
import type { ActionMessage, JSX } from "effect-ui-tsx/jsx-runtime"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
import { Counter } from "../../examples/counter"
import { FilterField } from "../../examples/filter-field/module"
import { Panel as ExamplePanel } from "../../examples/panel/module"
import { SearchCatalog } from "../../examples/search/catalog"
import { Search } from "../../examples/search/module"
import { Fragile, Panel } from "../fixtures/children"
import { Rating } from "../fixtures/composition"

declare const action: {
  filter: (text: string) => ActionMessage
  rate: (stars: number) => ActionMessage
}
const ProvidedSearch = Search.pipe(
  Component.provide([SearchCatalog.http(new URL("https://catalog.example.invalid"))]),
)
// A function view next to component tags still works.
const Note = ({ text }: { text: string }) => <p>{text}</p>

export const accepted = (
  <main>
    <FilterField
      key="filter"
      placeholder="Type a fruit"
      onChanged={({ text }) => action.filter(text)}
    />
    <Counter key="counter" />
    <Rating key="rating" max={5} onRated={({ stars }) => action.rate(stars)} />
    <ProvidedSearch key="search" />
    <Note text="plain" />
  </main>
)

export const rejected = (
  <main>
    {/* @ts-expect-error The child requires its props. */}
    <FilterField key="bare" />
    {/* @ts-expect-error The prop is a string. */}
    <FilterField key="wrong" placeholder={1} />
    {/* @ts-expect-error The child has no such prop. */}
    <FilterField key="extra" placeholder="" label="Filter" />
    {/* @ts-expect-error The child emits no such event. */}
    <FilterField key="typo" placeholder="" onRenamed={() => action.filter("")} />
    {/* @ts-expect-error The event carries text, not value. */}
    <FilterField key="payload" placeholder="" onChanged={({ value }) => action.filter(value)} />
    {/* @ts-expect-error A handler returns one of the parent's actions. */}
    <FilterField key="return" placeholder="" onChanged={() => ({ _tag: "filter" })} />
    {/* @ts-expect-error Search still needs its catalog. */}
    <Search key="search" />
  </main>
)

// A function child reaches the builder, and what it embeds is checked as a tag is.
export const builderChildren = (
  <main>
    {(host) => host.em("from the builder")}
    {(host) => ProvidedSearch(host, { key: "provided" })}
  </main>
)
export const builderSearch = (
  // @ts-expect-error Search still needs its catalog, through the builder as through a tag.
  <main>{(host) => Search(host, { key: "search" })}</main>
)

// A prop may not be named like the things a tag already takes.
controller(model({ text: "" })).props({ once: Schema.Boolean, online: Schema.Boolean })
// @ts-expect-error A prop named like an event handler would be read as one.
controller(model({ text: "" })).props({ onChanged: Schema.String })
// @ts-expect-error JSX keeps key for itself.
controller(model({ text: "" })).props({ key: Schema.String })

export const options = (
  <main>
    <Panel key="panel" slots={{ title: "Title", body: <p>Body</p> }} />
    <Fragile
      key="fragile"
      broken={false}
      fallback={() => <p>down</p>}
      onFailure={() => action.rate(0)}
    />
    {/* @ts-expect-error The child declares no such slot. */}
    <Panel key="unknown" slots={{ footer: "Footer" }} />
    {/* @ts-expect-error A child without slots takes none. */}
    <Fragile key="slotless" broken={false} slots={{ title: "Title" }} />
    {/* @ts-expect-error A failure handler returns one of the parent's actions. */}
    <Fragile key="handler" broken={false} onFailure={() => "failed"} />
  </main>
)
// @ts-expect-error A tag already uses fallback.
controller(model({ text: "" })).props({ fallback: Schema.String })
// @ts-expect-error A tag already uses onFailure for a failed child.
controller(model({ text: "" })).events({ failure: {} })

// A feature's own slots: its view receives an outlet for each, and its tag takes content for them.
const frame = controller(model({ open: true }))
  .slots("title", "children")
  .actions(({ set }) => ({ setOpen: set("open") }))
export const FrameView: View<typeof frame> = ({ slots }) => (
  <section>
    <h2>{slots.title}</h2>
    {slots.children}
    {/* @ts-expect-error The controller declares no such slot. */}
    {slots.footer}
  </section>
)
export const framed = (
  <main>
    <ExamplePanel key="panel" slots={{ title: "Title" }}>
      <p>Inside</p>
    </ExamplePanel>
    {/* @ts-expect-error The panel declares no such slot. */}
    <ExamplePanel key="unknown" slots={{ footer: "Footer" }} />
  </main>
)

type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
// The error for a component that is not provided yet names the services it still requires.
export const namesWhatIsLeft: Same<
  JSX.LibraryManagedAttributes<typeof Search, {}>,
  {
    "Provide this component's Layers with Component.provide before using it as a tag": SearchCatalog
  }
> = true

// A declared component is a tag in the view, and what it requires becomes the feature's own.
const host = controller(model({ open: true }))
  .components({ Search })
  .actions(({ set }) => ({ setOpen: set("open") }))
const HostView: View<typeof host> = ({ components }) => <components.Search key="search" />
const HostFeature = component({ name: "HostFeature", controller: host, view: HostView })
export const requiresTheCatalog: Same<
  Component.Requirements<typeof HostFeature>,
  SearchCatalog
> = true
