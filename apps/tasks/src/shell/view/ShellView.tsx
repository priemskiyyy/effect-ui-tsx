import { Board } from "../../board/module"
import { AppRoute, boardLink } from "../../routes"
import { TaskPage } from "../../task/module"
import { Button } from "../../ui/Button"
import type { View } from "../module"

// Each page needs the tasks API. The checker passes that up to whoever mounts the shell, so main.ts
// provides it once, for every page.
export const ShellView: View = ({ state, action }) => (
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
            Board: () => <Board key="board" />,
            // The id is the key, so another task mounts a fresh page.
            Task: ({ params }) => (
              <TaskPage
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
