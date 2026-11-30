import type { View } from "../module"

// Each line is a component's path and the action it handled, as Effect UI's devtools would list it.
// The path's last part names the component, so it is set apart from the parts above it.
const Line = ({ line }: { line: string }) => {
  const [path = "", tag = ""] = line.split(" · ")
  const parent = path.lastIndexOf("/") + 1
  return (
    <code title={path}>
      <span class="path">{path.slice(0, parent)}</span>
      <span class="name">{path.slice(parent)}</span>
      <span class="separator"> · </span>
      <span class="tag">{tag}</span>
    </code>
  )
}

export const LogView: View = ({ state }) => (
  <div>
    {state.lines.length === 0 ? (
      <p class="empty">No messages yet. Use any of the examples.</p>
    ) : (
      <ol class="log">
        {state.lines.map((line, index) => (
          <li key={`${state.lines.length - index}:${line}`}>
            <Line line={line} />
          </li>
        ))}
      </ol>
    )}
  </div>
)
