import assert from "node:assert/strict"
import test from "node:test"
import { Router } from "@effect/ui"
import { BrowserHost, BrowserRouter } from "@effect/ui/html"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import { Effect } from "effect"
import type * as Examples from "./fixtures/examples"
import { load, runDom, until } from "#support"

test("a feature is the shell of a routed app: links, unknown routes and navigation commands", async (t) => {
  const { Site, SiteRoute } = await load<typeof Examples>("tests/fixtures/examples.ts")
  GlobalRegistrator.register({ url: "http://localhost/#/about" })
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        // The props are the route the page was opened at.
        const root = yield* BrowserHost.mountEffect(Site, Router.props(SiteRoute), container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        const heading = () => container.querySelector("section h2")?.textContent
        yield* settled(() => heading() === "About")
        assert.equal(root.model()?.route._tag, "About")

        // A link printed from the route union is followed without leaving the page.
        const [home] = container.querySelectorAll("nav a")
        assert.ok(home instanceof HTMLAnchorElement)
        assert.equal(home.getAttribute("href"), "#/")
        home.click()
        yield* settled(() => container.querySelectorAll(".card").length === 8)
        assert.equal(root.model()?.route._tag, "Home")
        // The shell completes the title a page inside it sets.
        yield* settled(() => document.title === "Apple · effect-ui-tsx")

        // An address no route matches reaches the catch-all, and a command navigates back.
        // happy-dom changes the address without announcing it, so the test does what a browser would.
        window.history.pushState(null, "", "#/nowhere")
        window.dispatchEvent(new PopStateEvent("popstate"))
        yield* settled(() => heading() === "Page not found")
        container.querySelector<HTMLButtonElement>("section button")?.click()
        yield* settled(() => container.querySelectorAll(".card").length === 8)
        assert.equal(window.location.hash, "#/")
      }),
    ).pipe(Effect.provide(BrowserRouter.layerHash({ routes: SiteRoute }))),
  )
})
