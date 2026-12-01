import { Head, Router } from "@effect/ui"
import { HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { AppRoute } from "../../routes"
import { controller } from "../module"

export const shellController = controller()
  .props({ route: AppRoute })
  .init(({ route }) => ({ route, dark: false, notice: "" }))
  .head(() => [Head.titleTemplate((title) => `${title} · Tasks`)])
  .actions(({ on, set }) => ({
    changeRoute: on({ route: AppRoute }, (state, { route }) => ({ ...state, route, notice: "" })),
    setDark: set("dark"),
    notify: on({ text: Schema.String }, (state, { text }) => ({ ...state, notice: text })),
  }))
  .subscriptions(({ state, action }) => [
    // The router reports where the address bar is. Links and the back button both end up here.
    Router.subscription(AppRoute, state.route, (route) => action.changeRoute({ route })),
    // A keyboard shortcut for the whole page: Ctrl+D switches the theme.
    HtmlSubscription.onDocument("keydown", ({ key, ctrl }) =>
      ctrl && key === "d" ? action.setDark(!state.dark) : undefined,
    ),
  ])
