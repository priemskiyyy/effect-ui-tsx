// What "effect-ui-tsx/native" is to effect-ui-tsx-check: the same API, with the view and the
// component typed so that what a native view requires and sends is inferred. It exists only as
// types.
export { module } from "src/component/component"
export {
  controller,
  type ActionsController,
  type Controller,
  type ControllerBuilder,
} from "src/controller/controller"
export type { Helpers, Operation } from "src/controller/operation"
export { model, type Model } from "src/model/model"
export { component, type Mountable, type View, type ViewProps } from "src/native/checked/component"
export { createElement } from "src/native/runtime/jsx-runtime"
export type { InferredRequirements, Register } from "src/runtime/vocabulary"
