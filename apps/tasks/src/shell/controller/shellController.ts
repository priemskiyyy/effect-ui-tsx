import { Head, Router } from "@effect/ui"
import { HtmlSubscription } from "@effect/ui/html"
import { Schema } from "effect"
import { Board } from "../../board/module"
import { AppRoute } from "../../routes"
import { TaskPage } from "../../task/module"
import { controller } from "../module"

export const shellController = controller()
  .props({ route: AppRoute })
  // Declaring the pages here leaves the tasks API they need to whoever mounts the shell, so it is
  // provided in one place instead of on each page.
  .components({ BoardPage: Board, TaskDetailPage: TaskPage })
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
