import { Command, Query } from "@effect/ui"
import { Effect, Layer, Schema } from "effect"

export const Task = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  done: Schema.Boolean,
})
export type Task = typeof Task.Type

export class TaskNotFound extends Schema.TaggedError<TaskNotFound>()("TaskNotFound", {
  id: Schema.String,
}) {}
export class TaskRejected extends Schema.TaggedError<TaskRejected>()("TaskRejected", {
  reason: Schema.String,
}) {}

// Every query that reads tasks carries this tag, and every command that writes them invalidates it.
export const TasksTag = Query.Tag("tasks")

// A store in memory that answers after a delay, standing in for a server.
const store = new Map<string, Task>(
  ["Read the README", "Write a feature", "Ship it"].map((title, index) => [
    `t${index + 1}`,
    { id: `t${index + 1}`, title, done: index === 0 },
  ]),
)
let nextId = store.size + 1
const respond = <A, E>(answer: Effect.Effect<A, E>) => Effect.delay(answer, "250 millis")

export class ListTasks extends Query.Service<ListTasks>()("tasks/List", {
  args: {},
  success: Schema.Array(Task),
  error: TaskRejected,
  staleTime: "30 seconds",
  tags: [TasksTag],
}) {}

export class GetTask extends Query.Service<GetTask>()("tasks/Get", {
  args: { id: Schema.String },
  success: Task,
  error: TaskNotFound,
  staleTime: "30 seconds",
  tags: [TasksTag],
}) {}

export class AddTask extends Command.Service<AddTask>()("tasks/Add", {
  args: { title: Schema.String },
  success: Task,
  error: TaskRejected,
  invalidates: () => [TasksTag],
}) {}

export class SaveTask extends Command.Service<SaveTask>()("tasks/Save", {
  args: { task: Task },
  success: Task,
  error: TaskRejected,
  invalidates: () => [TasksTag],
}) {}

export class CompleteTask extends Command.Service<CompleteTask>()("tasks/Complete", {
  args: { id: Schema.String },
  success: Schema.String,
  error: TaskRejected,
  invalidates: () => [TasksTag],
}) {}

export class RemoveTask extends Command.Service<RemoveTask>()("tasks/Remove", {
  args: { id: Schema.String },
  success: Schema.String,
  error: TaskRejected,
  invalidates: () => [TasksTag],
}) {}

/** The whole tasks API. A feature that uses any of it is given this one Layer. */
export const TasksApi = Layer.mergeAll(
  ListTasks.toLayer(() => respond(Effect.sync(() => [...store.values()]))),
  GetTask.toLayer(({ id }) => {
    const task = store.get(id)
    return respond(task ? Effect.succeed(task) : Effect.fail(new TaskNotFound({ id })))
  }),
  AddTask.toLayer(({ title }) =>
    respond(
      title.length > 60
        ? Effect.fail(new TaskRejected({ reason: "A title has at most 60 characters." }))
        : Effect.sync(() => {
            const task = { id: `t${nextId++}`, title, done: false }
            store.set(task.id, task)
            return task
          }),
    ),
  ),
  SaveTask.toLayer(({ task }) =>
    respond(
      Effect.sync(() => {
        store.set(task.id, task)
        return task
      }),
    ),
  ),
  CompleteTask.toLayer(({ id }) =>
    respond(
      Effect.sync(() => {
        const task = store.get(id)
        if (task) {
          store.set(id, { ...task, done: true })
        }
        return id
      }),
    ),
  ),
  RemoveTask.toLayer(({ id }) =>
    respond(
      Effect.sync(() => {
        store.delete(id)
        return id
      }),
    ),
  ),
)
