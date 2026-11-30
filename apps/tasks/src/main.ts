import { Router } from "@effect/ui"
import { DevTools } from "@effect/ui-devtools"
import { BrowserHost, BrowserRouter } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { TasksApi } from "./api/tasks"
import { AppRoute } from "./routes"
import { Shell } from "./shell/module"

const container = document.getElementById("app")
if (!container) {
  throw new Error("index.html has no #app")
}

// Effect UI's own devtools: a panel in the corner with every action, the state after it, the
// component tree and time travel. A feature needs nothing extra to appear in it.
const devtools = import.meta.env.DEV ? DevTools.layer({ position: "BottomRight" }) : Layer.empty

Effect.runFork(
  Layer.launch(
    BrowserHost.mount(Shell, Router.props(AppRoute), container).pipe(
      // The tasks API is provided once, here, for every page that reads or writes tasks.
      Layer.provide([devtools, BrowserRouter.layerHash({ routes: AppRoute }), TasksApi]),
    ),
  ),
)
