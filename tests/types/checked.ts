// The types effect-ui-tsx-check checks a view against, written by hand the way it translates JSX.
import { Component } from "@effect/ui"
import { Schema } from "effect"
import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx/checked"
import * as jsx from "effect-ui-tsx/checked/jsx-runtime"
import { SearchCatalog } from "../../examples/search/catalog"
import { Search } from "../../examples/search/module"

declare const loose: jsx.Loose
type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

const counter = controller(model({ count: 0 })).actions(({ on }) => ({
  increment: on({}, ({ count }) => ({ count: count + 1 })),
}))
const tabs = controller(model({ tab: "one" }, { tab: Schema.Literals(["one", "two"]) })).actions(
  ({ set }) => ({ show: set("tab") }),
)
declare const counterAction: ViewProps<typeof counter>["action"]

// A handler returns the message of the feature whose view it is in.
export const TabsView = ((props, context) =>
  jsx.el(
    context,
    "nav",
    {},
    jsx.el(context, "button", { onClick: props.action.show("two") }, "Two"),
    jsx.el(context, "input", {
      onInput: ({ value }) => props.action.show(value === "1" ? "one" : "two"),
    }),
    // @ts-expect-error The counter's action is not a message of this feature.
    jsx.el(context, "button", { onClick: counterAction.increment }),
    // @ts-expect-error A message this feature does not have.
    jsx.el(context, "button", { onClick: { _tag: "hide" } }),
    // @ts-expect-error The JSX checks still apply, with their hints.
    jsx.el(context, "button", { onClik: props.action.show("one") }),
    // @ts-expect-error An input takes no children.
    jsx.el(context, "input", {}, "text"),
  )) satisfies View<typeof tabs>

// Outside a feature's view, a function view takes any feature's action.
const Note = (props: { text: string; onPick: jsx.ActionMessage }) =>
  jsx.el(loose, "p", { onClick: props.onPick }, props.text)
// @ts-expect-error A function view's props are checked as the tag's.
export const misnamed = jsx.tag(loose, Note, { txt: "x", onPick: counterAction.increment() })

// What a child requires reaches the element, the function view and the feature that show it.
const Results = (props: { title: string }) =>
  jsx.el(
    loose,
    "section",
    {},
    jsx.el(loose, "h2", {}, props.title),
    jsx.build(loose, (host) => Search(host, { key: "search" })),
  )
export const resultsNeed: Same<jsx.RequirementsOf<ReturnType<typeof Results>>, SearchCatalog> = true
const PageView = ((props, context) =>
  jsx.el(
    context,
    "main",
    {},
    props.state.tab === "one" ? jsx.tag(context, Results, { title: "Find" }) : "Nothing",
    jsx.fragment(
      context,
      [1, 2].map((key) => jsx.el(context, "p", { key }, key)),
    ),
  )) satisfies View<typeof tabs>
const Page = component({ name: "Page", controller: tabs, view: PageView })
export const pageNeeds: Same<Component.Requirements<typeof Page>, SearchCatalog> = true
export const pageMessage: Same<
  Component.Message<typeof Page>,
  { readonly _tag: "show" } & { readonly value: "one" | "two" }
> = true
const Provided = Page.pipe(
  Component.provide([SearchCatalog.http(new URL("https://catalog.example.invalid"))]),
)
export const providedNeeds: Same<Component.Requirements<typeof Provided>, never> = true

// Without `requirements: "inferred"`, a tag still takes only a provided component.
// @ts-expect-error Search still needs its catalog.
export const unprovided = jsx.tag(loose, Search, { key: "search" })
// A declared component is a tag, and its requirements are the feature's own.
const host = controller(model({}))
  .components({ Search })
  .actions(() => ({}))
const Host = component({
  name: "Host",
  controller: host,
  view: ({ components }, context) => jsx.tag(context, components.Search, { key: "search" }),
})
export const hostNeeds: Same<Component.Requirements<typeof Host>, SearchCatalog> = true

// A value annotated as JSX promises it needs nothing.
// @ts-expect-error The element needs the catalog.
export const annotated: jsx.JSX.Element = jsx.tag(loose, Results, { title: "Find" })
