import type { View } from "../module"

export const ClockView: View = ({ state, action }) => (
  <div class={["clock", state.running && "running"]}>
    <output>{state.ticks}</output>{" "}
    <button type="button" class="primary" onClick={action.setRunning(!state.running)}>
      {state.running ? "Stop" : "Start"}
    </button>
    <button type="button" disabled={state.ticks === 0} onClick={action.restart}>
      Restart
    </button>
  </div>
)
