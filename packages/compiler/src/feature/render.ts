interface ModuleParts {
  name: string
  controller: string
  factoryPath: string
  controllerPath: string
  viewName: string
  viewPath: string
}
// The runtime builds the message and update tables, so the module only connects the three parts.
export function renderModule({
  name,
  controller,
  factoryPath,
  controllerPath,
  viewName,
  viewPath,
}: ModuleParts) {
  return `import { component, type View as ViewOf, type ViewProps as ViewPropsOf } from "effect-ui-tsx"
import { ${controller} as featureController } from ${JSON.stringify(controllerPath)}
import { ${viewName} as featureView } from ${JSON.stringify(viewPath)}

export { controller } from ${JSON.stringify(factoryPath)}

/** The view of this feature: \`({ state, action, props }) => …\`. */
export type View = ViewOf<typeof featureController>
/** What the view receives. Use \`ViewProps["action"]\` to pass the actions to a function view. */
export type ViewProps = ViewPropsOf<typeof featureController>

export const ${name} = component({
  name: "${name}",
  controller: featureController,
  view: featureView,
})
`
}

/** The module a controller imports its bound `controller()` from. */
export function renderBindings(model: string) {
  return `import { controller as bind } from "effect-ui-tsx"
import { ${model} as featureModel } from "./model/model"

/** Starts this feature's controller: \`controller().actions(…)\`. */
export const controller = () => bind(featureModel)
`
}
