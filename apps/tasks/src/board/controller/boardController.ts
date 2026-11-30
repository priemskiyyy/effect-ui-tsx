import { Command } from "@effect/ui"
import { Schema } from "effect"
import { AddTask, CompleteTask, ListTasks, RemoveTask, SaveTask, Task } from "../../api/tasks"
import { controller } from "../module"

// Each write resolves to one of these two messages. The queries refresh by themselves, because
// the commands invalidate the tag they read.
const settle = Command.match({
  onSuccess: () => ({ _tag: "settled" as const }),
  onFailure: ({ reason }: { reason: string }) => ({ _tag: "failed" as const, reason }),
})

export const boardController = controller()
  .queries({ tasks: { query: ListTasks, args: () => ({}) } })
  .actions(({ on, set }) => ({
    changeDraft: set("draft"),
    setFilter: set("filter"),
    add: on({ title: Schema.String }, (state) => ({ ...state, draft: "", problem: "" })).run(
      (_, { title }) => AddTask.make({ title }).pipe(settle),
    ),
    toggle: on({ task: Task }, (state) => state).run((_, { task }) =>
      SaveTask.make({ task: { ...task, done: !task.done } }).pipe(settle),
    ),
    // A task dropped on the finish zone arrives here by its id.
    complete: on({ id: Schema.String }, (state) => state).run((_, { id }) =>
      CompleteTask.make({ id }).pipe(settle),
    ),
    remove: on({ id: Schema.String }, (state) => state).run((_, { id }) =>
      RemoveTask.make({ id }).pipe(settle),
    ),
    settled: on({}, (state) => state),
    failed: on({ reason: Schema.String }, (state, { reason }) => ({ ...state, problem: reason })),
  }))
