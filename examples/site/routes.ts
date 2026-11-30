import { Route } from "@effect/ui"

// The pages of the examples site. Build a link with SiteRoute.print, never by hand.
export const SiteRoute = Route.union({
  Home: Route.make("/"),
  About: Route.make("/about"),
  NotFound: Route.make("/*"),
})
