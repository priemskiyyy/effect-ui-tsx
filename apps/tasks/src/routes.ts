import { Route } from "@effect/ui"
import { Schema } from "effect"

export const AppRoute = Route.union({
  Board: Route.make("/"),
  Task: Route.make("/tasks/:id", { params: { id: Schema.String } }),
  NotFound: Route.make("/*"),
})

// A link is printed when a view renders, not when this file loads: the router decides how
// addresses are written, and it is set up after the imports.
export const boardLink = () => AppRoute.print(AppRoute.Board())
export const taskLink = (id: string) => AppRoute.print(AppRoute.Task({ params: { id } }))
