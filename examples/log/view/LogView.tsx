import type { View } from "../module"

// Each line is a component's path and the action it handled, as Effect UI's devtools would list it.
export const LogView: View = ({ state }) => (
  <div>
    {state.lines.length === 0 ? (
      <p>No messages yet. Use one of the examples above.</p>
    ) : (
      <ol class="log">
        {state.lines.map((line, index) => (
          <li key={`${state.lines.length - index}:${line}`}>
            <code>{line}</code>
          </li>
        ))}
      </ol>
    )}
  </div>
)
