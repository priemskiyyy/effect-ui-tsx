import { controller } from "../module"

export const preferencesController = controller().actions(({ set }) => ({
  subscribe: set("subscribed"),
  save: set("savedName"),
}))
