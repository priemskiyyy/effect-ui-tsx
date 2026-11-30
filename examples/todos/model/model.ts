import { Schema } from "effect"
import { model } from "effect-ui-tsx"

const Todo = Schema.Struct({ id: Schema.Number, title: Schema.String, done: Schema.Boolean })
export type Todo = typeof Todo.Type

export const todosModel = model(
  { draft: "", nextId: 1, todos: [] },
  { draft: Schema.String, nextId: Schema.Number, todos: Schema.Array(Todo) },
)
