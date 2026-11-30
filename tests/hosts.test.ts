import assert from "node:assert/strict"
import test from "node:test"
import { Router } from "@effect/ui"
import { BrowserRouter, HtmlHydrate, HtmlServer } from "@effect/ui/html"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import { HtmlScene } from "@effect/ui/html/testing"
import { Locator, Story } from "@effect/ui/testing"
import { Effect } from "effect"
import type * as Examples from "./fixtures/examples"
import { load, runDom, until } from "#support"

const examples = "tests/fixtures/examples.ts"

test("a feature renders to HTML on the server, with its child and the child's props", async () => {
  const { FilteredList } = await load<typeof Examples>(examples)
  const page = await runDom(HtmlServer.renderToHtml(FilteredList, {}))
  assert.match(page.html, /<input type="search" placeholder="Type a fruit" value>/)
  assert.match(page.html, /<li>Apple<\/li>.*<li>Peach<\/li>/)
  // The state of the feature and of its child travels with the page, ready for hydration.
  assert.deepEqual(page.model, { filter: "" })
  assert.deepEqual(page.state["/FilteredList/FilterField[filter]"], { text: "" })
})

test("a feature runs in Effect UI's story host", async () => {
  const { FilterField } = await load<typeof Examples>(examples)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const story = yield* Story.make(FilterField, { placeholder: "Find" })
        // A story sends messages without a view or a DOM, and checks what the feature reports.
        // A message is a plain object: the action's name as its tag, next to its payload.
        story.send({ _tag: "changeText", value: "needle" })
        assert.deepEqual(story.model, { text: "needle" })
        story.emitted({ _tag: "changed", text: "needle" })
        // Setting the same value again changes nothing and reports nothing.
        story.send({ _tag: "changeText", value: "needle" })
        story.send({ _tag: "clear" })
        assert.deepEqual(story.model, { text: "" })
        story.emitted({ _tag: "changed", text: "" })
      }),
    ),
  )
})

test("a story lists the subscriptions a feature declares for its state", async () => {
  const { Clock } = await load<typeof Examples>(examples)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const story = yield* Story.make(Clock, { interval: 1000 })
        // Nothing runs in a story, so a subscription is known by its name and key.
        assert.equal(story.subscriptions.includes("tick:1000"), false)
        story.send({ _tag: "setRunning", value: true })
        assert.ok(story.subscriptions.includes("tick:1000"), story.subscriptions.join())
        story.send({ _tag: "tick" })
        assert.deepEqual(story.model, { ticks: 1, running: true })
        story.send({ _tag: "setRunning", value: false })
        assert.equal(story.subscriptions.includes("tick:1000"), false)
      }),
    ),
  )
})

test("a server-rendered feature is hydrated: its nodes are adopted and its queries are not fetched again", async (t) => {
  const { FilteredList, Facts, GetFact } = await load<typeof Examples>(examples)
  // On the server: no DOM, and the query runs there.
  const list = await runDom(HtmlServer.renderToHtml(FilteredList, {}))
  const facts = await runDom(
    HtmlServer.renderToHtml(Facts, {}).pipe(Effect.provide(GetFact.inMemory(1))),
  )
  assert.match(facts.html, /Apple seeds need a cold winter/)

  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const mountPoint = (html: string) => {
    const container = document.createElement("div")
    container.innerHTML = html
    document.body.append(container)
    return container
  }
  // The state travels as JSON, as it would inside the page.
  const shipped = (state: typeof list.state) => JSON.parse(HtmlServer.serializeState(state))
  let fetched = 0
  const countingFetcher = GetFact.toLayer(() =>
    Effect.sync(() => {
      fetched++
      return "fetched in the browser"
    }),
  )
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        // A feature with a child: the server's nodes stay, and then respond.
        const container = mountPoint(list.html)
        const input = container.querySelector("input")
        const firstRow = container.querySelector("li")
        assert.ok(input && firstRow)
        const root = yield* HtmlHydrate.hydrateEffect(
          FilteredList,
          {},
          container,
          shipped(list.state),
        )
        yield* root.adopted
        assert.equal(container.querySelector("input"), input)
        assert.equal(container.querySelector("li"), firstRow)
        input.value = "ap"
        input.dispatchEvent(new Event("input", { bubbles: true }))
        yield* Effect.promise(() => until(() => container.querySelectorAll("li").length === 3))
        assert.deepEqual(root.model(), { filter: "ap" })

        // A feature with a query: the result the server shipped is shown, not fetched again.
        const page = mountPoint(facts.html)
        const hydrated = yield* HtmlHydrate.hydrateEffect(Facts, {}, page, shipped(facts.state))
        yield* hydrated.adopted
        assert.match(page.textContent ?? "", /Apple seeds need a cold winter/)
        assert.equal(fetched, 0)
        // It is live: another choice is fetched in the browser.
        const banana = [...page.querySelectorAll("button")].find(
          (button) => button.textContent === "Banana",
        )
        banana?.click()
        yield* Effect.promise(() =>
          until(() => page.textContent?.includes("fetched in the browser")),
        )
        assert.equal(fetched, 1)
      }),
    ).pipe(Effect.provide(countingFetcher)),
  )
})

test("the whole examples site is rendered ahead of time and hydrated behind a hash router", async (t) => {
  const { prerender, Site, SiteRoute } = await load<typeof Examples>(examples)
  const page = await runDom(prerender)
  assert.equal(page.head, "<title data-eui>Apple · effect-ui-tsx</title>")
  assert.equal(page.html.split('class="card"').length - 1, 8)

  GlobalRegistrator.register({ url: "http://localhost/" })
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  container.innerHTML = page.html
  document.body.append(container)
  const about = container.querySelector('a[href="#/about"]')
  const count = container.querySelector<HTMLButtonElement>(".card > div button")
  assert.ok(about instanceof HTMLAnchorElement && count)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* HtmlHydrate.hydrateEffect(
          Site,
          Router.props(SiteRoute),
          container,
          JSON.parse(HtmlServer.serializeState(page.state)),
        )
        yield* root.adopted
        // Every node the server sent is still the one on the page, and now it responds.
        assert.equal(container.querySelector('a[href="#/about"]'), about)
        assert.equal(container.querySelector(".card > div button"), count)
        count.click()
        yield* Effect.promise(() => until(() => count.textContent === "Clicked 1 times"))
        about.click()
        yield* Effect.promise(() =>
          until(() => container.querySelector("section h2")?.textContent === "About"),
        )
      }),
    ).pipe(Effect.provide(BrowserRouter.layerHash({ routes: SiteRoute }))),
  )
})

test("a scene renders a feature's view and plays clicks without a browser", async () => {
  const { Clock } = await load<typeof Examples>(examples)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const scene = yield* HtmlScene.make(Clock, { interval: 1000 })
        scene.expect(Locator.text("Start")).toExist()
        // A click is checked against the view, sent to the feature, and the view is drawn again.
        scene.click(Locator.text("Start"))
        scene.expect(Locator.text("Stop")).toExist()
        scene.click(Locator.text("Stop"))
        scene.expect(Locator.text("Start")).toExist()
      }),
    ),
  )
})
