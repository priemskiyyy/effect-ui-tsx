// effect-ui-tsx for Effect UI's native element set, `@effect/ui-native`. The model and the
// controller are the same as on the web. The component and its view are drawn as native views.
export { component, type Mountable, type View, type ViewProps } from "src/native/component"
export { module } from "src/component/component"
export {
  controller,
  type ActionsController,
  type Controller,
  type ControllerBuilder,
} from "src/controller/controller"
export type { Helpers, Operation } from "src/controller/operation"
export { model, type Model } from "src/model/model"
export { createElement } from "src/native/runtime/jsx-runtime"
export type { InferredRequirements, Register } from "src/runtime/vocabulary"
