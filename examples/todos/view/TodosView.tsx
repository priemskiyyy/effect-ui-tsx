import type { View, ViewProps } from "../module"
import type { Todo } from "../model/model"

type Action = ViewProps["action"]

// A function view is a plain function. It receives the feature's actions as a prop.
const TodoRow = ({ todo, action }: { todo: Todo; action: Action }) => (
  <li class={["todo", todo.done && "done"]}>
    <label>
      <input type="checkbox" checked={todo.done} onInput={() => action.toggle({ id: todo.id })} />{" "}
      {todo.title}
    </label>
    <button
      type="button"
      aria-label={`Remove ${todo.title}`}
      onClick={() => action.remove({ id: todo.id })}
    >
      ×
    </button>
  </li>
)

export const TodosView: View = ({ state, action }) => (
  <form onSubmit={action.add}>
    <label>
      New todo
      <input value={state.draft} onInput={({ value }) => action.changeDraft(value)} />
    </label>
    <button type="submit" disabled={state.draft.trim() === ""}>
      Add
    </button>
    <ul>
      {state.todos.map((todo) => (
        <TodoRow key={todo.id} todo={todo} action={action} />
      ))}
    </ul>
    <p>{state.todos.filter((todo) => !todo.done).length} left</p>
  </form>
)
