import { Command } from "@effect/ui"
import { Alert } from "@effect/ui-native/kit"
import { Result, Schema } from "effect"
import { controller } from "effect-ui-tsx/native"
import { tasksModel } from "./model.ts"

// Clearing asks first, in the platform's own alert, as a list that loses work should.
const confirmClear = (count: number) =>
  Alert.Alert.make({
    title: count === 1 ? "Clear the done task?" : `Clear ${count} done tasks?`,
    message: "They leave the list for good.",
    buttons: [
      { id: "keep", text: "Keep", style: "cancel" },
      { id: "clear", text: "Clear", style: "destructive" },
    ],
  }).pipe(
    Command.map((answer) => ({
      _tag: "confirmed" as const,
      clear: Result.isSuccess(answer) && answer.success === "clear",
    })),
  )

export const tasksController = controller(tasksModel)
  .props({ dark: Schema.Boolean, mono: Schema.String })
  .actions(({ on, set }) => ({
    type: set("draft"),
    add: on({}, (state) => {
      const title = state.draft.trim()
      if (title === "") {
        return state
      }
      return {
        draft: "",
        nextId: state.nextId + 1,
        tasks: [...state.tasks, { id: state.nextId, title, done: false }],
      }
    }),
    toggle: on({ id: Schema.Number }, (state, { id }) => ({
      ...state,
      tasks: state.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    })),
    clear: on({}, (state) => state).run((state) =>
      confirmClear(state.tasks.filter((task) => task.done).length),
    ),
    confirmed: on({ clear: Schema.Boolean }, (state, { clear }) =>
      clear ? { ...state, tasks: state.tasks.filter((task) => !task.done) } : state,
    ),
  }))
