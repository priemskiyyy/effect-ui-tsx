import { Schema } from "effect"
import { model } from "effect-ui-tsx/native"

export const Task = Schema.Struct({ id: Schema.Number, title: Schema.String, done: Schema.Boolean })
export type Task = typeof Task.Type

export const tasksModel = model(
  {
    draft: "",
    nextId: 5,
    tasks: [
      { id: 1, title: "Write the model", done: true },
      { id: 2, title: "Write the controller", done: true },
      { id: 3, title: "Write the view in TSX", done: false },
      { id: 4, title: "Run it on a phone", done: false },
    ],
  },
  { draft: Schema.String, nextId: Schema.Number, tasks: Schema.Array(Task) },
)
