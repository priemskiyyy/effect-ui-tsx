import { controller } from "../module"

export const dashboardController = controller().actions(({ set }) => ({
  setCompact: set("compact"),
}))
