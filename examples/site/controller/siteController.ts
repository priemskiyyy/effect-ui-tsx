import { Command, Head, Router } from "@effect/ui"
import { SiteRoute } from "../routes"
import { controller } from "../module"

export const siteController = controller()
  .props({ route: SiteRoute })
  .init(({ route }) => ({ route }))
  // Each page's title is completed here.
  .head(() => [Head.titleTemplate((title) => `${title} · effect-ui-tsx`)])
  .actions(({ on }) => ({
    changeRoute: on({ route: SiteRoute }, (_, { route }) => ({ route })),
    // Navigation is a command. The subscription below reports where it led.
    goHome: on({}, (state) => state).run(() =>
      Router.push(SiteRoute, SiteRoute.Home()).pipe(Command.asNoop),
    ),
  }))
  .subscriptions(({ state, action }) => [
    Router.subscription(SiteRoute, state.route, (route) => action.changeRoute({ route })),
  ])
