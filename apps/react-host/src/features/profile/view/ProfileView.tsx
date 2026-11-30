/** @jsxImportSource effect-ui-tsx */
import type { View } from "../module"

export const ProfileView: View = ({ state, action, props }) => {
  const name = state.draft.trim()
  return (
    <form class="space-y-3 rounded-lg border border-slate-200 p-4" onSubmit={action.save}>
      <label class="block space-y-1">
        <span class="text-sm text-slate-500">Display name</span>
        <input
          name="name"
          value={state.draft}
          onInput={({ value }) => action.edit(value)}
          class="w-full rounded-md border border-slate-300 px-3 py-1.5"
        />
      </label>
      <button
        type="submit"
        disabled={name === "" || name === props.name}
        class="rounded-md bg-indigo-600 px-3 py-1.5 text-sm text-white disabled:opacity-40"
      >
        Save
      </button>
    </form>
  )
}
