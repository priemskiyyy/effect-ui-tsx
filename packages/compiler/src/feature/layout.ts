import { join } from "node:path"

/** The ending of every file the compiler writes. TypeScript and bundlers resolve it before `.ts`. */
export const generatedExtension = ".effect-ui.ts"

/** The file that makes a folder a feature. */
export const declarationFile = "module.ts"

/**
 * Where a feature keeps its files and where the compiler puts its own. This is the one place the
 * folder convention is written down.
 */
export function featureLayout(root: string) {
  return {
    /** The authored `module({ name })` declaration. */
    declaration: join(root, declarationFile),
    model: join(root, "model/model.ts"),
    /** Searched for the single `*Controller.ts` when the declaration names none. */
    controllers: join(root, "controller"),
    view: (name: string) => join(root, "view", name + "View.tsx"),
    /** The generated module that imports of `./module` resolve to. */
    module: join(root, "module" + generatedExtension),
    bindings: join(root, "bindings" + generatedExtension),
    /** Used when a controller named `bindings.ts` would give its companion the bindings' name. */
    alternateBindings: join(root, "bindings.factory" + generatedExtension),
    lock: join(root, ".effect-ui-tsx.lock"),
  }
}

/** The generated copy of a controller, written next to it. */
export const companionOf = (controller: string) =>
  controller.slice(0, -".ts".length) + generatedExtension
