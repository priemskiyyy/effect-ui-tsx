import { Schema } from "effect"
import { controller } from "../module"

export const todosController = controller().actions(({ on, set }) => ({
  changeDraft: set("draft"),
  add: on({}, (state) => {
    const title = state.draft.trim()
    if (!title) {
      return state
    }
    return {
      draft: "",
      nextId: state.nextId + 1,
      todos: [...state.todos, { id: state.nextId, title, done: false }],
    }
  }),
  toggle: on({ id: Schema.Number }, (state, { id }) => ({
    ...state,
    todos: state.todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
  })),
  remove: on({ id: Schema.Number }, (state, { id }) => ({
    ...state,
    todos: state.todos.filter((todo) => todo.id !== id),
  })),
}))
