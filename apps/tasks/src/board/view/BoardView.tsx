import { AsyncResult } from "effect/reactivity"
import type { Task } from "../../api/tasks"
import { taskLink } from "../../routes"
import { Button } from "../../ui/Button"
import type { View, ViewProps } from "../module"
import { filters } from "../model/model"

type Action = ViewProps["action"]

const TaskRow = ({ task, action }: { task: Task; action: Action }) => (
  <li
    // A row can be dragged. What it carries is plain data, here the task's id.
    draggable={{ "text/plain": task.id }}
    class="flex cursor-grab items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700"
  >
    <input
      type="checkbox"
      class="size-4 accent-indigo-600"
      checked={task.done}
      aria-label={`Done: ${task.title}`}
      onInput={() => action.toggle({ task })}
    />
    <a
      href={taskLink(task.id)}
      class={["flex-1 hover:underline", task.done && "text-slate-400 line-through"]}
    >
      {task.title}
    </a>
    <Button
      look="danger"
      label={`Remove ${task.title}`}
      onClick={() => action.remove({ id: task.id })}
    >
      ×
    </Button>
  </li>
)

export const BoardView: View = ({ state, action, queries }) => (
  <section class="space-y-4">
    <form
      class="flex gap-2"
      onSubmit={({ fields }) =>
        fields.title?.trim() ? action.add({ title: fields.title.trim() }) : undefined
      }
    >
      <input
        name="title"
        class="flex-1 rounded-md border border-slate-300 bg-transparent px-3 py-1.5 dark:border-slate-600"
        placeholder="What needs doing?"
        value={state.draft}
        onInput={({ value }) => action.changeDraft(value)}
      />
      <Button look="primary" type="submit" disabled={state.draft.trim() === ""}>
        Add
      </Button>
    </form>
    {state.problem !== "" && (
      <p
        role="alert"
        class="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200"
      >
        {state.problem}
      </p>
    )}
    <div class="flex gap-1" role="group" aria-label="Filter">
      {filters.map((filter) => (
        <Button
          key={filter}
          look={filter === state.filter ? "primary" : "quiet"}
          onClick={() => action.setFilter(filter)}
        >
          {filter}
        </Button>
      ))}
    </div>
    {AsyncResult.match(queries.tasks, {
      onInitial: () => <p class="text-slate-500">Loading tasks…</p>,
      onFailure: () => <p role="alert">The tasks could not be loaded.</p>,
      onSuccess: ({ value: tasks }) => {
        const shown = tasks.filter(
          (task) => state.filter === "all" || (state.filter === "done") === task.done,
        )
        return (
          <div class="space-y-2">
            <ul class="space-y-2">
              {shown.map((task) => (
                <TaskRow key={task.id} task={task} action={action} />
              ))}
            </ul>
            <div
              id="finish"
              dropTarget={{ accepts: ["text/plain"], dropEffect: "move" }}
              onDrop={({ data }) =>
                data["text/plain"] ? action.complete({ id: data["text/plain"] }) : undefined
              }
              class="rounded-lg border-2 border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-600"
            >
              Drop a task here to finish it
            </div>
            <p class="text-sm text-slate-500">
              {tasks.filter((task) => !task.done).length} of {tasks.length} left
            </p>
          </div>
        )
      },
    })}
  </section>
)
