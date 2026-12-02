import { Schema } from "effect"
import { controller } from "effect-ui-tsx/native"
import { tasksModel } from "./model.ts"

export const tasksController = controller(tasksModel)
  .props({ dark: Schema.Boolean, mono: Schema.String })
  .actions(({ on, set }) => ({
    type: set("draft"),
    add: on({}, (state) => {
      const title = state.draft.trim()
      if (title === "") {
        return state
      }
      return {
        draft: "",
        nextId: state.nextId + 1,
        tasks: [...state.tasks, { id: state.nextId, title, done: false }],
      }
    }),
    toggle: on({ id: Schema.Number }, (state, { id }) => ({
      ...state,
      tasks: state.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    })),
    clear: on({}, (state) => ({ ...state, tasks: state.tasks.filter((task) => !task.done) })),
  }))
