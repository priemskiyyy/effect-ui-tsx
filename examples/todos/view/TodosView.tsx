import type { View, ViewProps } from "../module"
import type { Todo } from "../model/model"
import { Close } from "../../ui/icons"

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
      class="remove"
      aria-label={`Remove ${todo.title}`}
      onClick={() => action.remove({ id: todo.id })}
    >
      <Close />
    </button>
  </li>
)

export const TodosView: View = ({ state, action }) => (
  <form class="todos" onSubmit={action.add}>
    <label>
      New todo
      <input
        value={state.draft}
        placeholder="What needs doing?"
        onInput={({ value }) => action.changeDraft(value)}
      />
    </label>
    <button type="submit" class="primary" disabled={state.draft.trim() === ""}>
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
