import { AsyncResult } from "effect/reactivity"
import { boardLink } from "../../routes"
import { Button } from "../../ui/Button"
import type { View } from "../module"

export const TaskPageView: View = ({ state, action, queries }) => (
  <section class="space-y-4">
    <a href={boardLink()} class="text-sm text-indigo-600 hover:underline dark:text-indigo-400">
      ← All tasks
    </a>
    {AsyncResult.match(queries.task, {
      onInitial: () => <p class="text-slate-500">Loading…</p>,
      onFailure: () => <p role="alert">This task does not exist.</p>,
      onSuccess: ({ value: task }) => (
        <form
          class="space-y-3"
          onSubmit={({ fields }) =>
            action.save({ task: { ...task, title: fields.title?.trim() || task.title } })
          }
        >
          <label class="block space-y-1">
            <span class="text-sm text-slate-500">Title</span>
            <input
              name="title"
              defaultValue={task.title}
              class="w-full rounded-md border border-slate-300 bg-transparent px-3 py-1.5 dark:border-slate-600"
            />
          </label>
          <p class="text-sm">{task.done ? "Done" : "Not done yet"}</p>
          <div class="flex gap-2">
            <Button look="primary" type="submit" disabled={state.saving}>
              {state.saving ? "Saving…" : "Save"}
            </Button>
            <Button onClick={() => action.save({ task: { ...task, done: !task.done } })}>
              {task.done ? "Mark as open" : "Mark as done"}
            </Button>
          </div>
        </form>
      ),
    })}
  </section>
)
