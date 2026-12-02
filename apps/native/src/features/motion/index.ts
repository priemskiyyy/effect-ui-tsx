import { component } from "effect-ui-tsx/native"
import { motionController } from "./controller.ts"
import { MotionView } from "./MotionView.tsx"

export const Motion = component({ name: "Motion", controller: motionController, view: MotionView })
