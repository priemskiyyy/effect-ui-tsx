import type { View } from "effect-ui-tsx/native"
import { Pressable } from "effect-ui-tsx/native/kit"
import { Button, Chrome, font, palettes, radius, Window } from "../../ui/index.ts"
import type { tasksController } from "./controller.ts"
import { TaskRow } from "./TaskRow.tsx"

export const TasksView: View<typeof tasksController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  const done = state.tasks.filter((task) => task.done).length
  return (
    <Window p={p} testID="tasks">
      <Chrome p={p} label="tasks.tsx">
        <text style={{ color: p.fg, fontSize: 13, fontWeight: "600" }}>Tasks</text>
        <view
          style={{
            paddingHorizontal: 7,
            paddingVertical: 1,
            borderRadius: radius.pill,
            backgroundColor: p.accentSoft,
          }}
        >
          <text testID="tasks-done" style={{ color: p.accent, fontSize: 11, fontWeight: "600" }}>
            {`${done} of ${state.tasks.length}`}
          </text>
        </view>
      </Chrome>
      <view style={{ flexDirection: "row", gap: 8, padding: 12 }}>
        <input
          testID="task-draft"
          value={state.draft}
          placeholder="Add a task"
          placeholderTextColor={p.fgSubtle}
          returnKeyType="done"
          onInput={(event) => action.type(event.value)}
          onSubmit={() => action.add()}
          style={{
            flex: 1,
            height: 44,
            paddingHorizontal: 12,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: p.fieldBorder,
            backgroundColor: p.field,
            color: p.fg,
            fontSize: 15,
          }}
        />
        <Button
          p={p}
          testID="task-add"
          label="Add"
          disabled={state.draft.trim() === ""}
          onPress={() => action.add()}
        />
      </view>
      <view style={{ borderTopWidth: 1, borderColor: p.border }}>
        {state.tasks.map((task, index) => (
          <TaskRow
            key={task.id}
            p={p}
            task={task}
            last={index === state.tasks.length - 1}
            action={action}
          />
        ))}
      </view>
      <view
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderTopWidth: 1,
          borderColor: p.border,
          backgroundColor: p.stage,
        }}
      >
        <text style={{ fontFamily: font.mono, color: p.fgSubtle, fontSize: 11 }}>
          {`${state.tasks.length - done} left`}
        </text>
        <Pressable testID="tasks-clear" disabled={done === 0} onPress={() => action.clear()}>
          <text
            style={{ color: done === 0 ? p.fgSubtle : p.accent, fontSize: 13, fontWeight: "600" }}
          >
            Clear done
          </text>
        </Pressable>
      </view>
    </Window>
  )
}
