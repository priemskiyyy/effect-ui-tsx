import { controller } from "../module"

// The panel owns whether it is open. Its parent owns the title and what goes inside.
export const panelController = controller()
  .slots("title", "children")
  .actions(({ set }) => ({ setOpen: set("open") }))
