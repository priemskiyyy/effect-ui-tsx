// What "effect-ui-tsx" is to effect-ui-tsx-check: the same API, with the view and the component
// typed so that what a view requires and sends is inferred. It exists only as types.
export {
  controller,
  createElement,
  model,
  module,
  type ActionsController,
  type Controller,
  type ControllerBuilder,
  type Helpers,
  type InferredRequirements,
  type Model,
  type Mountable,
  type Operation,
  type Register,
} from "src/index"
export { component, type View, type ViewProps } from "src/checked/component"
