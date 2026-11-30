import { Command, Head } from "@effect/ui"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { GetTask, SaveTask, Task } from "../../api/tasks"
import { controller } from "../module"

export const taskController = controller()
  .props({ id: Schema.String })
  .events({ renamed: { title: Schema.String } })
  // The query's args come from the props, so another id reads another task.
  .queries({ task: { query: GetTask, args: ({ props }) => ({ id: props.id }) } })
  .head(({ queries }) => [
    Head.title(AsyncResult.isSuccess(queries.task) ? queries.task.value.title : "Task"),
  ])
  .actions(({ on }) => ({
    save: on({ task: Task }, () => ({ saving: true })).run((_, { task }) =>
      SaveTask.make({ task }).pipe(
        Command.match({
          onSuccess: ({ title }) => ({ _tag: "saved" as const, title }),
          onFailure: () => ({ _tag: "saved" as const, title: task.title }),
        }),
      ),
    ),
    saved: on({ title: Schema.String }, () => ({ saving: false })).emit(
      "renamed",
      (_, { title }) => ({
        title,
      }),
    ),
  }))
