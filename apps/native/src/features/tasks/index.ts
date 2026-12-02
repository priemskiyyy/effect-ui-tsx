import { component } from "effect-ui-tsx/native"
import { tasksController } from "./controller.ts"
import { TasksView } from "./TasksView.tsx"

export const Tasks = component({ name: "Tasks", controller: tasksController, view: TasksView })
