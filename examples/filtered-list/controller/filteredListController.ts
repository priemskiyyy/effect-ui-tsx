import { controller } from "../module"

export const filteredListController = controller().actions(({ set }) => ({
  filter: set("filter"),
}))
