import type { ViewProps } from "effect-ui-tsx/native"
import { Pressable } from "effect-ui-tsx/native/kit"
import type { Palette } from "../../ui/index.ts"
import type { tasksController } from "./controller.ts"
import type { Task } from "./model.ts"

type Action = ViewProps<typeof tasksController>["action"]

// One task: a check that fills when it is done, and its title, struck through.
export const TaskRow = (props: { p: Palette; task: Task; last: boolean; action: Action }) => {
  const { p, task } = props
  return (
    <Pressable
      testID={`task-${task.id}`}
      role="checkbox"
      accessibilityLabel={task.title}
      accessibilityState={{ checked: task.done }}
      onPress={() => props.action.toggle({ id: task.id })}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderBottomWidth: props.last ? 0 : 1,
        borderColor: p.border,
      }}
      pressedStyle={{ backgroundColor: p.muted }}
    >
      <view
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 1.5,
          borderColor: task.done ? p.successFill : p.borderStrong,
          backgroundColor: task.done ? p.successFill : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <text style={{ color: "#ffffff", fontSize: 12, fontWeight: "800" }}>
          {task.done ? "✓" : ""}
        </text>
      </view>
      <text
        style={{
          flex: 1,
          fontSize: 15,
          color: task.done ? p.fgSubtle : p.fg,
          textDecorationLine: task.done ? "line-through" : "none",
        }}
      >
        {task.title}
      </text>
    </Pressable>
  )
}
