import { MessageLog, Router } from "@effect/ui"
import { BrowserHost, BrowserRouter, HtmlHydrate } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { Socket } from "effect/socket"
import { memory } from "./log/memory"
import { Site } from "./site/module"
import { SiteRoute } from "./site/routes"

const container = document.getElementById("app")
if (!container) {
  throw new Error("index.html has no #app")
}

// The page keeps its message log in memory, which the last panel shows. Open it with
// ?devtools=ws://localhost:PORT to also stream the log to Effect UI's devtools.
const inMemory = Layer.succeed(MessageLog.MessageLog, memory)
const devtools = new URLSearchParams(location.search).get("devtools")
const log = devtools
  ? MessageLog.fanout([
      inMemory,
      MessageLog.socket(devtools).pipe(Layer.provide(Socket.layerWebSocketConstructorGlobal)),
    ])
  : inMemory

// The route lives in the URL's fragment, which works on any static host.
const router = BrowserRouter.layerHash({ routes: SiteRoute })

// A page built with `pnpm build:examples` was rendered ahead of time and carries its state. The
// browser adopts that HTML instead of building it again. The dev server sends an empty page.
const shipped = document.getElementById("state")?.textContent
const site = shipped
  ? HtmlHydrate.hydrate(Site, Router.props(SiteRoute), container, JSON.parse(shipped))
  : BrowserHost.mount(Site, Router.props(SiteRoute), container)

Effect.runFork(Layer.launch(site.pipe(Layer.provide([log, router]))))
