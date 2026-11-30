import { Router } from "@effect/ui"
import { HtmlServer } from "@effect/ui/html"
import { Effect } from "effect"
import { Site } from "./site/module"
import { SiteRoute } from "./site/routes"

/**
 * Renders the examples site at its home route without a browser, as a build step or a server
 * would. The result holds the HTML, the head, and the state the browser hydrates from.
 */
export const prerender = Effect.suspend(() => {
  // The browser keeps the route in the URL's fragment, so links are printed the same way here.
  SiteRoute.setBase("#")
  return HtmlServer.renderToHtml(Site, { route: SiteRoute.Home() })
}).pipe(Effect.provide(Router.memory({ routes: SiteRoute, url: "/" })))
