import type { View } from "../module"

export const PanelView: View = ({ state, action, slots }) => (
  <section class="card">
    <h2>
      <button type="button" aria-expanded={state.open} onClick={action.setOpen(!state.open)}>
        {slots.title}
      </button>
    </h2>
    {/* The slot stays placed while the panel is closed, so what is inside keeps its state. */}
    <div hidden={!state.open}>{slots.children}</div>
  </section>
)
