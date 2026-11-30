import { model } from "effect-ui-tsx"
import { SiteRoute } from "../routes"

// The route is state like any other: the router's subscription sends an action when it changes.
export const siteModel = model({ route: SiteRoute.Home() }, { route: SiteRoute })
