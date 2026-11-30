/** @jsxImportSource effect-ui-tsx */
import type { View } from "../module"

const button = "rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"

export const CounterView: View = ({ state, action, props }) => (
  <section class="space-y-3 rounded-lg border border-slate-200 p-4">
    <h2 class="font-medium">{props.owner}'s counter</h2>
    <p role="status" class="text-3xl tabular-nums">
      {state.count}
    </p>
    <div class="flex gap-2">
      <button type="button" class={[button, "bg-indigo-600 text-white"]} onClick={action.add}>
        Add {props.step}
      </button>
      <button type="button" class={button} disabled={state.count === 0} onClick={action.restart}>
        Restart
      </button>
    </div>
  </section>
)
