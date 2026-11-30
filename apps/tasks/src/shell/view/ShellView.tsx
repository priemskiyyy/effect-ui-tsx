import { AppRoute, boardLink } from "../../routes"
import { Button } from "../../ui/Button"
import type { View } from "../module"

export const ShellView: View = ({ state, action, components: { BoardPage, TaskDetailPage } }) => (
  <div class={state.dark && "dark"}>
    <div class="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div class="mx-auto max-w-2xl space-y-6 p-6">
        <header class="flex items-center justify-between">
          <a href={boardLink()} class="text-xl font-semibold">
            Tasks
          </a>
          <div class="flex gap-2">
            <Button onClick={action.setDark(!state.dark)}>{state.dark ? "Light" : "Dark"}</Button>
          </div>
        </header>
        {state.notice !== "" && (
          <p
            role="status"
            class="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          >
            {state.notice}
          </p>
        )}
        <main>
          {AppRoute.match(state.route, {
            Board: () => <BoardPage key="board" />,
            // The id is the key, so another task mounts a fresh page.
            Task: ({ params }) => (
              <TaskDetailPage
                key={params.id}
                id={params.id}
                onRenamed={({ title }) => action.notify({ text: `Saved “${title}”.` })}
                fallback={() => <p role="alert">This page could not be shown.</p>}
              />
            ),
            NotFound: () => (
              <p>
                Nothing here. <a href={boardLink()}>Back to the tasks</a>
              </p>
            ),
          })}
        </main>
      </div>
    </div>
  </div>
)
