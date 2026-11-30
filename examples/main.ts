import { MessageLog, Router } from "@effect/ui"
import { DevTools } from "@effect/ui-devtools"
import { BrowserHost, BrowserRouter, HtmlHydrate } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { memory } from "./log/memory"
import { Site } from "./site/module"
import { SiteRoute } from "./site/routes"

const container = document.getElementById("app")
if (!container) {
  throw new Error("index.html has no #app")
}

// One message log feeds two readers: the log panel, a feature that reads it from memory, and
// Effect UI's devtools, an overlay in the corner with the timeline, state diffs and time travel.
// Open the page with ?devtools=http://127.0.0.1:4774 to also connect a devtools server.
const server = new URLSearchParams(location.search).get("devtools") ?? undefined
const log = MessageLog.fanout([
  Layer.succeed(MessageLog.MessageLog, memory),
  DevTools.layer({ position: "BottomRight", server }),
])

// The route lives in the URL's fragment, which works on any static host.
const router = BrowserRouter.layerHash({ routes: SiteRoute })

// A page built with `pnpm build:examples` was rendered ahead of time and carries its state. The
// browser adopts that HTML instead of building it again. The dev server sends an empty page.
const shipped = document.getElementById("state")?.textContent
const site = shipped
  ? HtmlHydrate.hydrate(Site, Router.props(SiteRoute), container, JSON.parse(shipped))
  : BrowserHost.mount(Site, Router.props(SiteRoute), container)

Effect.runFork(Layer.launch(site.pipe(Layer.provide([log, router]))))
